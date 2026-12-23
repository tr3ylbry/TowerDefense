// Only builds prepared for Labs may link out. The query selects context,
// never a destination supplied by the visitor or the game's own origin.
const labsPage = "https://www.treydmarktech.com/labs";

export function validateLabsReturn(value?: string): string | null {
  if (!value) return null;
  if (value !== labsPage) throw new Error("Unexpected AVA_LABS_RETURN_URL");
  return labsPage;
}

export function labsReturn(value: string | null, search: string): string | null {
  const from = new URLSearchParams(search).getAll("from");
  return value === labsPage && from.length === 1 && from[0] === "labs" ? labsPage : null;
}
