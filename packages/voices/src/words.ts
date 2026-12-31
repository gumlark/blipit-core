/** How a line's words are written in a pack's list, whatever its capitals and punctuation. */
export const keyOf = (text: string): string =>
  text
    .toLowerCase()
    .replace(/[’]/g, "'")
    .replace(/[^a-z0-9']+/g, " ")
    .trim();

export const sentencesOf = (text: string): string[] =>
  // "St. Louis" is one word to the ear.
  (text.replace(/\bSt\. /g, "St ").match(/[^.!?…]+[.!?…]*["”]?/g) ?? [text])
    .map((sentence) => sentence.trim())
    .filter(Boolean);
