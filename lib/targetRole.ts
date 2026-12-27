/** Carries the role typed on the homepage through sign-up into the template gallery. */
const KEY = "skillmatch:targetRole";

export function saveTargetRole(role: string) {
  try {
    if (role.trim()) localStorage.setItem(KEY, role.trim().slice(0, 120));
  } catch {
    /* storage unavailable */
  }
}

export function readTargetRole(): string {
  try {
    return localStorage.getItem(KEY) ?? "";
  } catch {
    return "";
  }
}

export function clearTargetRole() {
  try {
    localStorage.removeItem(KEY);
  } catch {
    /* ignore */
  }
}
