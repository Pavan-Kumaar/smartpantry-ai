const SYNONYM_MAP: Record<string, string> = {
  "chicken breast": "chicken",
  "boneless chicken": "chicken",
  "chicken thigh": "chicken",
  "chicken thighs": "chicken",
  "thick yogurt": "yogurt",
  "greek yogurt": "yogurt",
  "plain yogurt": "yogurt",
  "spring onions": "green onion",
  "scallions": "green onion",
  "cilantro": "coriander",
  "garbanzo beans": "chickpeas",
  "roma tomatoes": "tomato",
  "cherry tomatoes": "tomato",
  "extra virgin olive oil": "olive oil",
  "all-purpose flour": "flour",
};

function simpleSingularize(word: string): string {
  if (word.length <= 3) return word;
  if (word.endsWith("ies")) return `${word.slice(0, -3)}y`;
  if (word.endsWith("es") && /(ch|sh|x|z|s)es$/.test(word)) return word.slice(0, -2);
  if (word.endsWith("s") && !word.endsWith("ss")) return word.slice(0, -1);
  return word;
}

export function normalizeIngredient(raw: string): string {
  const cleaned = raw
    .trim()
    .toLowerCase()
    .replace(/[^\w\s-]/g, "")
    .replace(/\s+/g, " ");

  if (!cleaned) return "";
  if (SYNONYM_MAP[cleaned]) return SYNONYM_MAP[cleaned];

  const words = cleaned.split(" ");
  const last = words[words.length - 1];
  words[words.length - 1] = simpleSingularize(last);

  const singularized = words.join(" ");
  return SYNONYM_MAP[singularized] ?? singularized;
}

export function normalizeList(items: string[]): string[] {
  return Array.from(new Set(items.map(normalizeIngredient).filter(Boolean)));
}