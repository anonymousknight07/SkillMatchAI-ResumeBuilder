import "server-only";

/**
 * Provider-agnostic LLM client for free / open-weight models.
 *
 * Every provider below exposes an OpenAI-compatible `/chat/completions`
 * endpoint, so we talk to all of them with plain `fetch` — no vendor SDK.
 *
 * Providers are tried in order (AI_PROVIDERS, or auto-detected from which
 * keys are set). If one fails or is rate-limited, the next one is used.
 */

export type ProviderId =
  | "groq"
  | "openrouter"
  | "huggingface"
  | "ollama"
  | "custom";

interface ProviderConfig {
  id: ProviderId;
  label: string;
  baseUrl: string;
  apiKey?: string;
  model: string;
  /** Whether the endpoint understands `response_format: { type: "json_object" }`. */
  jsonMode: boolean;
  extraHeaders?: Record<string, string>;
}

const env = (key: string) => {
  const v = process.env[key];
  return v && v.trim() !== "" ? v.trim() : undefined;
};

function getProvider(id: ProviderId): ProviderConfig | null {
  switch (id) {
    case "groq": {
      const apiKey = env("GROQ_API_KEY");
      if (!apiKey) return null;
      return {
        id,
        label: "Groq",
        baseUrl: "https://api.groq.com/openai/v1",
        apiKey,
        // Meta Llama 3.3 70B — open weights, free tier on Groq.
        model: env("GROQ_MODEL") ?? "llama-3.3-70b-versatile",
        jsonMode: true,
      };
    }
    case "openrouter": {
      const apiKey = env("OPENROUTER_API_KEY");
      if (!apiKey) return null;
      return {
        id,
        label: "OpenRouter",
        baseUrl: "https://openrouter.ai/api/v1",
        apiKey,
        // `:free` variants cost nothing. Swap for any open model on openrouter.ai/models?q=free
        model: env("OPENROUTER_MODEL") ?? "meta-llama/llama-3.3-70b-instruct:free",
        jsonMode: true,
        extraHeaders: {
          "HTTP-Referer": env("NEXT_PUBLIC_BASE_URL") ?? "http://localhost:3000",
          "X-Title": "SkillMatch AI",
        },
      };
    }
    case "huggingface": {
      const apiKey = env("HF_TOKEN");
      if (!apiKey) return null;
      return {
        id,
        label: "Hugging Face",
        baseUrl: "https://router.huggingface.co/v1",
        apiKey,
        model: env("HF_MODEL") ?? "Qwen/Qwen2.5-72B-Instruct",
        jsonMode: false,
      };
    }
    case "ollama": {
      const baseUrl = env("OLLAMA_BASE_URL");
      if (!baseUrl) return null;
      return {
        id,
        label: "Ollama (local)",
        baseUrl: baseUrl.replace(/\/$/, "") + "/v1",
        model: env("OLLAMA_MODEL") ?? "qwen2.5:7b",
        jsonMode: true,
      };
    }
    case "custom": {
      const baseUrl = env("AI_BASE_URL");
      const model = env("AI_MODEL");
      if (!baseUrl || !model) return null;
      return {
        id,
        label: "Custom",
        baseUrl: baseUrl.replace(/\/$/, ""),
        apiKey: env("AI_API_KEY"),
        model,
        jsonMode: env("AI_JSON_MODE") !== "false",
      };
    }
  }
}

const DEFAULT_ORDER: ProviderId[] = [
  "groq",
  "openrouter",
  "huggingface",
  "custom",
  "ollama",
];

export function getProviderChain(): ProviderConfig[] {
  const requested = env("AI_PROVIDERS")
    ?.split(",")
    .map((p) => p.trim().toLowerCase())
    .filter(Boolean) as ProviderId[] | undefined;

  const order = requested?.length ? requested : DEFAULT_ORDER;
  return order
    .map((id) => (DEFAULT_ORDER.includes(id) ? getProvider(id) : null))
    .filter((p): p is ProviderConfig => p !== null);
}

export function describeAiSetup() {
  return getProviderChain().map((p) => ({ provider: p.label, model: p.model }));
}

export class AIError extends Error {}

type Message = { role: "system" | "user" | "assistant"; content: string };

interface CompletionOptions {
  temperature?: number;
  maxTokens?: number;
  json?: boolean;
}

async function callProvider(
  provider: ProviderConfig,
  messages: Message[],
  opts: CompletionOptions,
  useJsonMode: boolean
): Promise<string> {
  const res = await fetch(`${provider.baseUrl}/chat/completions`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...(provider.apiKey ? { Authorization: `Bearer ${provider.apiKey}` } : {}),
      ...provider.extraHeaders,
    },
    body: JSON.stringify({
      model: provider.model,
      messages,
      temperature: opts.temperature ?? 0.7,
      max_tokens: opts.maxTokens ?? 2048,
      ...(useJsonMode ? { response_format: { type: "json_object" } } : {}),
    }),
    signal: AbortSignal.timeout(Number(env("AI_TIMEOUT_MS") ?? 60_000)),
    cache: "no-store",
  });

  if (!res.ok) {
    const body = await res.text().catch(() => "");
    const err = new AIError(
      `${provider.label} ${res.status}: ${body.slice(0, 300)}`
    );
    (err as any).status = res.status;
    throw err;
  }

  const data = await res.json();
  const content: string | undefined = data?.choices?.[0]?.message?.content;
  if (!content) throw new AIError(`${provider.label} returned an empty reply`);
  return content;
}

export async function complete(
  messages: Message[],
  opts: CompletionOptions = {}
): Promise<{ text: string; provider: string; model: string }> {
  const chain = getProviderChain();
  if (chain.length === 0) {
    throw new AIError(
      "No AI provider configured. Set GROQ_API_KEY, OPENROUTER_API_KEY, HF_TOKEN or OLLAMA_BASE_URL in .env.local."
    );
  }

  const errors: string[] = [];
  for (const provider of chain) {
    const wantJson = !!opts.json && provider.jsonMode;
    try {
      const text = await callProvider(provider, messages, opts, wantJson);
      return { text, provider: provider.label, model: provider.model };
    } catch (e: any) {
      // Some models reject response_format — retry once without it.
      if (wantJson && e?.status === 400) {
        try {
          const text = await callProvider(provider, messages, opts, false);
          return { text, provider: provider.label, model: provider.model };
        } catch (e2: any) {
          errors.push(e2?.message ?? String(e2));
          continue;
        }
      }
      errors.push(e?.message ?? String(e));
    }
  }

  console.error("[ai] all providers failed:\n" + errors.join("\n"));
  throw new AIError(
    "The AI service is busy or unreachable right now. Please try again in a moment."
  );
}

/** Pull a JSON value out of a model reply (handles <think> blocks, code fences, chatter). */
export function extractJson<T = unknown>(raw: string): T {
  let text = raw.replace(/<think>[\s\S]*?<\/think>/gi, "").trim();

  const fenced = text.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fenced) text = fenced[1].trim();

  try {
    return JSON.parse(text) as T;
  } catch {
    // fall through to bracket scanning
  }

  const firstObj = text.indexOf("{");
  const firstArr = text.indexOf("[");
  const start =
    firstObj === -1
      ? firstArr
      : firstArr === -1
      ? firstObj
      : Math.min(firstObj, firstArr);
  if (start === -1) throw new AIError("The AI reply did not contain JSON.");

  const open = text[start];
  const close = open === "{" ? "}" : "]";
  const end = text.lastIndexOf(close);
  if (end <= start) throw new AIError("The AI reply contained malformed JSON.");

  return JSON.parse(text.slice(start, end + 1)) as T;
}

const SYSTEM_PROMPT =
  "You are SkillMatch AI, an expert career coach and professional resume writer. " +
  "You write concise, specific, achievement-oriented content in the first person without pronouns " +
  "(resume style), favour strong action verbs and concrete results, and never invent facts, numbers, employers or placeholders " +
  "like [Company] or XX%. When asked for JSON you reply with valid JSON only — no prose, no markdown.";

export async function askJson<T>(
  prompt: string,
  opts: CompletionOptions = {}
): Promise<T> {
  const { text } = await complete(
    [
      { role: "system", content: SYSTEM_PROMPT },
      { role: "user", content: prompt },
    ],
    { ...opts, json: true }
  );
  return extractJson<T>(text);
}
