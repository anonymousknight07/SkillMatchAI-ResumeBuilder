/** Fields kept in version history. The photo is left out to keep versions small. */
export const VERSIONED_FIELDS = [
  "firstName", "lastName", "jobTitle", "address", "phone", "email", "summary",
  "experience", "education", "skills", "customSections", "socialProfiles",
  "themeColor", "template", "fontFamily", "photoPosition",
  "sectionOrder", "hiddenSections", "latexSource",
] as const;

const LISTS = ["experience", "education", "skills", "customSections", "socialProfiles", "sectionOrder", "hiddenSections"];
const KEEP_CURRENT = ["themeColor", "template", "fontFamily", "photoPosition", "latexSource"];

/** Turns a stored version into a full set of editor fields (absent = empty then). */
export function versionToFields(data: Record<string, any>): Record<string, any> {
  const out: Record<string, any> = {};
  for (const f of VERSIONED_FIELDS) {
    if (data?.[f] !== undefined) out[f] = data[f];
    else if (!KEEP_CURRENT.includes(f)) out[f] = LISTS.includes(f) ? [] : "";
  }
  return out;
}
