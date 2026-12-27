<picture>
  <source media="(prefers-color-scheme: dark)" srcset="public/brand/logo-dark.svg">
  <img src="public/brand/logo.svg" alt="SkillMatch" height="56">
</picture>

# SkillMatch AI
<img width="1821" height="842" alt="image" src="https://github.com/user-attachments/assets/62f7b23d-ac60-465d-ab4d-ab11874ae864" />


**The open-source resume builder that matches you to the job.**
Write with AI, score your fit against any job description, fix weak spots and walk into the interview prepared, all powered by **free, open-weight models** (Llama, Qwen and others) that you can swap or run 100% locally with Ollama.

## ✨ What makes it different

| | Feature | How it works |
|---|---|---|
| 🎯 | **Job Match & ATS score** | Paste a job post. You get an instant **keyword coverage score** with matched and missing terms (computed in your browser), plus an AI **recruiter fit score**, strengths, gaps, an action plan and a **tailored summary**. Click a missing term to add it to your skills, and make a **tailored copy** of your resume for that job in one click, with or without AI. |
| 🩺 | **Live Resume Health** | A built-in *resume linter* scores your resume (A+…E) as you type. It flags missing metrics, weak openers ("responsible for…"), clichés, first-person voice, length problems and missing sections, and each tip opens the section that needs work. It runs **offline** and needs no AI. |
| 🪄 | **Bullet Enhancer** | Rewrites your own bullets with strong action verbs, without inventing facts or numbers. |
| ✍️ | **Section writers** | Summaries (using your real experience as context), achievement bullets in three styles, education blurbs and **skill suggestions** as one-click chips. The prompts tell the model to use your own notes and never to make up numbers, but check every line before you send it. |
| 📝 | **Cover Letter generator** | Four tones, built only from facts in your resume and mapped to the job's top needs. Edit it, copy it or download it. |
| 🎤 | **Interview Prep** | 8 likely questions (behavioural, technical and *gap probes*) with STAR answer hints and a **practice mode** that hides hints until you've answered. |
| 📣 | **Personal Brand kit** | LinkedIn headlines, an About section and a 30-second elevator pitch. |
| 📥 | **Import your old resume** | Paste text and the AI structures it into sections. Upload a [JSON Resume](https://jsonresume.org) file and it imports with zero AI. |
| 🗂 | **Template gallery** | An Overleaf-style gallery at `/templates`: filter by editor type and tags, search, preview, and start a resume from any design in one click. |
| 🧮 | **LaTeX resumes** | A split-screen code editor (CodeMirror with LaTeX highlighting) next to a live **PDF preview** compiled with a full TeX Live. It auto-compiles and autosaves, Ctrl/Cmd+S recompiles, compile errors link to their line, and **Fix with AI** repairs broken documents. Five original templates (ATS Classic, Modern Sidebar, Banner, Academic CV, Compact) can be filled with the content of any of your form-based resumes. You can download the `.tex` and the PDF, and share a link to the PDF. |
| 📌 | **Application tracker** | A drag-and-drop board at `/applications` (Saved, Applied, Interview, Offer, Closed). Link the resume you sent, see its keyword match, set follow-up dates, export CSV. |
| 🕘 | **Version history** | Versions are saved as you edit, or named by you. Compare any version with today's and restore it; the current state is backed up first. |
| ⌨️ | **Fast editor** | Autosave, undo/redo, drag to reorder entries and sections, hide sections, click the preview to edit, and a `Ctrl+K` command menu. |
| 🎨 | **4 templates, any colour, 3 typefaces** | Classic, Modern (sidebar), Minimal and Executive, each with a print-perfect **A4 PDF**. Pick from 15 print-safe accent colours or any custom colour. |
| 🔓 | **Own your data** | Export to **JSON Resume** (open standard) or ATS-safe plain text. Duplicate resumes to tailor one per job. |

## 🧠 AI: free and open source

There is no vendor SDK. The app talks to any **OpenAI-compatible** endpoint, and you can configure several providers. They are tried **in order with automatic fallback** when one is down or rate-limited.

| Provider | Default model | Cost |
|---|---|---|
| [Groq](https://console.groq.com) | `llama-3.3-70b-versatile` (Meta Llama 3.3, open weights) | Free tier |
| [OpenRouter](https://openrouter.ai) | `meta-llama/llama-3.3-70b-instruct:free` | Free |
| [Hugging Face](https://huggingface.co/settings/tokens) | `Qwen/Qwen2.5-72B-Instruct` | Free credits |
| [Ollama](https://ollama.com) (local) | `qwen2.5:7b` | Free, fully private |
| Any OpenAI-compatible server | your choice (LM Studio, vLLM, llama.cpp…) | – |

You can override any model with an env var (`GROQ_MODEL`, `OPENROUTER_MODEL`, `HF_MODEL`, `OLLAMA_MODEL`). The client strips `<think>` reasoning blocks, so reasoning models such as DeepSeek-R1 or Qwen3 work too.

AI features require sign-in and are rate-limited per user (`AI_RATE_LIMIT_PER_MINUTE`, default 15) to protect your free quota. The Resume Health score and keyword matching **never call an AI**.

With no provider configured, the AI buttons say so and everything else keeps working.

## 🚀 Setup

```bash
git clone https://github.com/your-username/skill-match-ai.git
cd skill-match-ai
npm install
cp .env.example .env.local   # then fill in Clerk, MongoDB and at least one AI provider
npm run dev
```

**Fully local AI (no API keys):**

```bash
ollama pull qwen2.5:7b
# in .env.local
OLLAMA_BASE_URL=http://localhost:11434
```

Other scripts: `npm run build`, `npm run typecheck`.

## 🧮 LaTeX compilation

LaTeX is compiled server-side by a [LaTeX-on-HTTP](https://github.com/YtoTech/latex-on-http) server (open source, full TeX Live). By default the app uses the free public instance. If you want resume text to stay on your own infrastructure, run your own server (see that project's README for the Docker image) and set `LATEX_COMPILE_URL`. Compiling requires sign-in and is rate-limited per user.

## 🗂 Project structure

- **`app/`**: routes: landing, dashboard, `my-resume/[id]/edit`, `view` (public share page) and `studio` (Career Studio)
- **`components/templates/`**: the template gallery
- **`components/latex/`** and **`lib/latex/`**: the LaTeX code editor, the original templates, data→LaTeX conversion and log parsing
- **`app/api/latex/`**: the compile proxy and the public PDF route for shared LaTeX resumes
- **`components/resume/`**: pure, A4-sized resume templates (`ResumeDocument`, `ScaledResume`, the 4 templates)
- **`components/studio/`**: Career Studio tabs (Job Match, Health, Cover Letter, Interview, Brand)
- **`components/layout/my-resume/`**: the step-by-step editor and its forms
- **`app/error.tsx`**, **`app/not-found.tsx`** and **`components/common/LoadError.tsx`**: what people see when something can't load. Lists and editors show a retry instead of an empty page, and nothing is saved while they do
- **`lib/ai/client.ts`**: provider-agnostic LLM client with fallback and robust JSON parsing
- **`lib/actions/ai.actions.ts`**: all AI server actions (auth-checked, rate-limited)
- **`lib/resume/analyzer.ts`**: offline ATS keyword matcher and resume linter
- **`lib/resume/format.ts`**: date formatting, plain-text export, JSON Resume import/export
- **`lib/actions/resume.actions.ts`**: MongoDB CRUD with ownership checks

## Tech stack

Next.js 14 (App Router, Server Actions) · TypeScript · Tailwind CSS · shadcn/ui · Clerk · MongoDB/Mongoose · open-source LLMs via OpenAI-compatible APIs

## Contributing

Contributions are welcome! Please open an issue to discuss the feature or bug before creating a pull request.

![transparentlogo](https://github.com/user-attachments/assets/07b16e6e-d07c-44d6-8b21-8717e7ff5d04)
