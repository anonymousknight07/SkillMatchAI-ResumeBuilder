/** Pull the useful "file:line: message" lines out of a TeX log. */
export function summariseLog(log: string) {
  const lines = log.split(/\r?\n/);
  const errors: { line: number | null; message: string }[] = [];
  lines.forEach((l, i) => {
    const m = l.match(/^\.\/[^:]+\.tex:(\d+):\s*(.*)$/) || l.match(/^!\s*(.*)$/);
    if (!m) return;
    const isFileLine = m.length === 3;
    const message = (isFileLine ? m[2] : m[1]) + (lines[i + 1]?.startsWith("l.") ? ` (${lines[i + 1].trim()})` : "");
    errors.push({ line: isFileLine ? Number(m[1]) : null, message: message.trim() });
  });
  // de-duplicate and keep it short
  const seen = new Set<string>();
  return errors.filter((e) => !seen.has(e.message) && seen.add(e.message)).slice(0, 12);
}
