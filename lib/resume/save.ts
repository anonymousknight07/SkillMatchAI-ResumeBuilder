/** Browser side of autosave. */
export async function patchResume(
  resumeId: string,
  patch: Record<string, any>
): Promise<{ success: true } | { success: false; error: string }> {
  const body = JSON.stringify(patch);
  const res = await fetch(`/api/resumes/${encodeURIComponent(resumeId)}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body,
    // Lets the save finish if the tab is closing. Browsers cap this at 64 KB.
    keepalive: new Blob([body]).size < 60_000,
  });
  const json = await res.json().catch(() => null);
  return json?.success ? { success: true } : { success: false, error: json?.error ?? "Couldn't save." };
}
