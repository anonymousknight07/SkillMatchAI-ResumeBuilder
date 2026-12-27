/**
 * Hands the email typed on the homepage to the sign-up form.
 * Kept out of the address bar, where it would end up in history and server logs.
 */
const KEY = "skillmatch:signUpEmail";

export function saveSignUpEmail(email: string) {
  try {
    sessionStorage.setItem(KEY, email);
  } catch {
    /* storage unavailable: they can type it again */
  }
}

export function readSignUpEmail(): string {
  try {
    return sessionStorage.getItem(KEY) ?? "";
  } catch {
    return "";
  }
}
