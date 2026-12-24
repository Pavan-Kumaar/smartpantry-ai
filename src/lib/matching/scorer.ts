import { normalizeIngredient, normalizeList } from "./normalize";

export type MealIntent = "any" | "salad" | "curry" | "quick-dinner" | "leftover-remix";

export interface MatchableIngredient {
  normalizedName: string;
  isOptional?: boolean;
}

export interface MatchableRecipe {
  id: string;
  title: string;
  category: string;
  cuisine?: string | null;
  prepTimeMinutes: number;
  ingredients: MatchableIngredient[];
}

export interface ScoredRecipe {
  recipe: MatchableRecipe;
  compatibilityScore: number; // 0 - 100
  youHave: string[];
  missing: string[];
  recommendedDressing?: string;
}

const SALAD_DRESSINGS: Record<string, string> = {
  mediterranean: "Lemon-herb olive oil vinaigrette",
  greek: "Oregano, lemon juice & olive oil",
  italian: "Balsamic & garlic vinaigrette",
  asian: "Sesame-ginger rice vinegar dressing",
  indian: "Mint-yogurt raita dressing",
};

function matchesIntent(recipe: MatchableRecipe, intent: MealIntent): boolean {
  if (intent === "any" || intent === "leftover-remix") return true;

  const category = recipe.category.toLowerCase();
  const title = recipe.title.toLowerCase();

  switch (intent) {
    case "salad":
      return category.includes("salad") || title.includes("salad");
    case "curry":
      return category.includes("curry") || title.includes("curry") || title.includes("masala");
    case "quick-dinner":
      return recipe.prepTimeMinutes <= 30;
    default:
      return true;
  }
}

export function rankRecipes(
  userIngredients: string[],
  recipes: MatchableRecipe[],
  intent: MealIntent = "any"
): ScoredRecipe[] {
  const normalizedUserSet = new Set(normalizeList(userIngredients));

  const filtered = recipes.filter((recipe) => matchesIntent(recipe, intent));

  const scored = filtered.map((recipe) => {
    const required = recipe.ingredients.filter((ing) => !ing.isOptional);
    const pool = required.length > 0 ? required : recipe.ingredients;

    const youHave: string[] = [];
    const missing: string[] = [];

    for (const ing of pool) {
      const norm = normalizeIngredient(ing.normalizedName);
      if (!norm) continue;
      if (normalizedUserSet.has(norm)) {
        youHave.push(norm);
      } else {
        missing.push(norm);
      }
    }

    const total = Math.max(1, pool.length);
    const compatibilityScore = Math.round((youHave.length / total) * 100);

    const cuisineKey = (recipe.cuisine ?? "").toLowerCase();
    const recommendedDressing =
      intent === "salad" || recipe.category.toLowerCase().includes("salad")
        ? SALAD_DRESSINGS[cuisineKey] ?? "Classic olive oil, lemon & mustard vinaigrette"
        : undefined;

    return {
      recipe,
      compatibilityScore,
      youHave,
      missing,
      recommendedDressing,
    };
  });

  return scored.sort((a, b) => {
    if (b.compatibilityScore !== a.compatibilityScore) {
      return b.compatibilityScore - a.compatibilityScore;
    }
    return a.recipe.prepTimeMinutes - b.recipe.prepTimeMinutes;
  });
}