/** A line without its step number or bullet, to compare two versions of a recipe. */
const bare = (line: string) => line.replace(/^\s*(?:\d+\s*[.)]|[-•*])\s*/, "").trim().toLowerCase();

/** The lines of a version, each with whether it differs from the original recipe (a step that only moved doesn't). */
export function changedLines(original: string, version: string): { text: string; changed: boolean }[] {
  const known = new Set(original.split(/\r?\n/).map(bare));
  return version.split(/\r?\n/).map((text) => ({ text, changed: text.trim() !== "" && !known.has(bare(text)) }));
}
