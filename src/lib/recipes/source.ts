import { createServerSupabaseClient } from "@/lib/supabase/server";
import { normalizeIngredient, normalizeList } from "@/lib/matching/normalize";
import type { MatchableRecipe } from "@/lib/matching/scorer";

export const MEALDB_ID_PREFIX = "mealdb-";
const MEALDB_BASE = "https://www.themealdb.com/api/json/v1/1";
const MEALDB_MAX_DETAILS = 16;
const MEALDB_MAX_QUERY_INGREDIENTS = 6;

export interface SourceRecipe extends MatchableRecipe {
  difficulty: string | null;
  caloriesEstimate: number | null;
  costTier: string | null;
  youtubeVideoId: string | null;
  instructions: string[];
}

export type RecipeSource = "database" | "themealdb";

interface DbRecipeRow {
  id: string;
  title: string;
  category: string | null;
  cuisine: string | null;
  prep_time_minutes: number | null;
  difficulty: string | null;
  calories_estimate: number | null;
  cost_tier: string | null;
  youtube_video_id: string | null;
  instructions: string[] | null;
  recipe_ingredients:
    | {
        is_optional: boolean;
        ingredients: { normalized_name: string } | null;
      }[]
    | null;
}

interface MealDbMeal {
  idMeal: string;
  strMeal: string;
  strCategory: string | null;
  strArea: string | null;
  strInstructions: string | null;
  strYoutube: string | null;
  [key: string]: string | null;
}

function extractYoutubeId(url: string | null): string | null {
  if (!url) return null;
  const match = url.match(/(?:v=|\/embed\/|youtu\.be\/)([A-Za-z0-9_-]{11})/);
  return match ? match[1] : null;
}

function splitInstructions(raw: string | null): string[] {
  if (!raw) return [];
  return raw
    .split(/\r?\n+/)
    .map((line) => line.replace(/^(step\s*)?\d+[.):]?\s*$/i, "").trim())
    .filter(Boolean);
}

function mapMealDbMeal(meal: MealDbMeal): SourceRecipe {
  const names = new Set<string>();
  for (let i = 1; i <= 20; i++) {
    const raw = meal[`strIngredient${i}`];
    const norm = raw ? normalizeIngredient(raw) : "";
    if (norm) names.add(norm);
  }
  const instructions = splitInstructions(meal.strInstructions);

  return {
    id: `${MEALDB_ID_PREFIX}${meal.idMeal}`,
    title: meal.strMeal,
    category: meal.strCategory ?? "General",
    cuisine: meal.strArea,
    prepTimeMinutes: Math.max(15, instructions.length * 4),
    difficulty: instructions.length > 8 ? "Intermediate" : "Beginner",
    caloriesEstimate: 450,
    costTier: "$$",
    youtubeVideoId: extractYoutubeId(meal.strYoutube),
    instructions,
    ingredients: Array.from(names).map((normalizedName) => ({ normalizedName })),
  };
}

async function fetchMealDb<T>(path: string): Promise<T | null> {
  try {
    const res = await fetch(`${MEALDB_BASE}/${path}`, {
      next: { revalidate: 86400 },
    });
    if (!res.ok) return null;
    return (await res.json()) as T;
  } catch {
    return null;
  }
}

async function lookupMealDb(id: string): Promise<SourceRecipe | null> {
  const data = await fetchMealDb<{ meals: MealDbMeal[] | null }>(
    `lookup.php?i=${encodeURIComponent(id)}`
  );
  const meal = data?.meals?.[0];
  return meal ? mapMealDbMeal(meal) : null;
}

const INTENT_SEARCH_TERMS: Partial<Record<string, string[]>> = {
  curry: ["curry", "masala"],
  salad: ["salad"],
};

async function loadIntentMeals(intent: string): Promise<SourceRecipe[]> {
  const terms = INTENT_SEARCH_TERMS[intent] ?? [];
  const results = await Promise.all(
    terms.map((term) =>
      fetchMealDb<{ meals: MealDbMeal[] | null }>(
        `search.php?s=${encodeURIComponent(term)}`
      )
    )
  );
  return results.flatMap((r) => (r?.meals ?? []).map(mapMealDbMeal));
}

async function loadFromMealDb(
  userIngredients: string[],
  intent: string
): Promise<SourceRecipe[]> {
  const [byIngredient, byIntent] = await Promise.all([
    loadMealDbByIngredients(userIngredients),
    loadIntentMeals(intent),
  ]);
  const unique = new Map<string, SourceRecipe>();
  for (const recipe of [...byIngredient, ...byIntent]) unique.set(recipe.id, recipe);
  return Array.from(unique.values());
}

async function loadMealDbByIngredients(
  userIngredients: string[]
): Promise<SourceRecipe[]> {
  const queryIngredients = normalizeList(userIngredients).slice(
    0,
    MEALDB_MAX_QUERY_INGREDIENTS
  );

  const hitCounts = new Map<string, number>();
  const filterResults = await Promise.all(
    queryIngredients.map((ing) =>
      fetchMealDb<{ meals: { idMeal: string }[] | null }>(
        `filter.php?i=${encodeURIComponent(ing.replace(/\s+/g, "_"))}`
      )
    )
  );
  for (const result of filterResults) {
    for (const meal of result?.meals ?? []) {
      hitCounts.set(meal.idMeal, (hitCounts.get(meal.idMeal) ?? 0) + 1);
    }
  }

  const ids = Array.from(hitCounts.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, MEALDB_MAX_DETAILS)
    .map(([id]) => id);

  if (ids.length === 0) {
    const fallback = await fetchMealDb<{ meals: MealDbMeal[] | null }>("search.php?s=");
    return (fallback?.meals ?? []).slice(0, MEALDB_MAX_DETAILS).map(mapMealDbMeal);
  }

  const details = await Promise.all(ids.map(lookupMealDb));
  return details.filter((r): r is SourceRecipe => r !== null);
}

async function loadFromDatabase(): Promise<SourceRecipe[] | null> {
  let supabase;
  try {
    supabase = await createServerSupabaseClient();
  } catch {
    return null;
  }

  const { data, error } = await supabase
    .from("recipes")
    .select(
      `id, title, category, cuisine, prep_time_minutes, difficulty,
       calories_estimate, cost_tier, youtube_video_id, instructions,
       recipe_ingredients ( is_optional, ingredients ( normalized_name ) )`
    )
    .limit(500);

  if (error || !data || data.length === 0) return null;

  return (data as unknown as DbRecipeRow[]).map((row) => ({
    id: row.id,
    title: row.title,
    category: row.category ?? "General",
    cuisine: row.cuisine,
    prepTimeMinutes: row.prep_time_minutes ?? 25,
    difficulty: row.difficulty,
    caloriesEstimate: row.calories_estimate,
    costTier: row.cost_tier,
    youtubeVideoId: row.youtube_video_id,
    instructions: row.instructions ?? [],
    ingredients: (row.recipe_ingredients ?? [])
      .filter((ri) => ri.ingredients?.normalized_name)
      .map((ri) => ({
        normalizedName: ri.ingredients!.normalized_name,
        isOptional: ri.is_optional,
      })),
  }));
}

export async function loadRecipeCandidates(
  userIngredients: string[],
  intent = "any"
): Promise<{ recipes: SourceRecipe[]; source: RecipeSource }> {
  const fromDb = await loadFromDatabase();
  if (fromDb) return { recipes: fromDb, source: "database" };
  return {
    recipes: await loadFromMealDb(userIngredients, intent),
    source: "themealdb",
  };
}

export async function getRecipeById(id: string): Promise<SourceRecipe | null> {
  if (id.startsWith(MEALDB_ID_PREFIX)) {
    const mealId = id.slice(MEALDB_ID_PREFIX.length);
    return /^\d+$/.test(mealId) ? lookupMealDb(mealId) : null;
  }

  if (!/^[0-9a-f-]{36}$/i.test(id)) return null;

  let supabase;
  try {
    supabase = await createServerSupabaseClient();
  } catch {
    return null;
  }

  const { data, error } = await supabase
    .from("recipes")
    .select(
      "id, title, category, cuisine, prep_time_minutes, difficulty, calories_estimate, cost_tier, youtube_video_id, instructions"
    )
    .eq("id", id)
    .maybeSingle();

  if (error || !data) return null;
  const row = data as unknown as Omit<DbRecipeRow, "recipe_ingredients">;

  return {
    id: row.id,
    title: row.title,
    category: row.category ?? "General",
    cuisine: row.cuisine,
    prepTimeMinutes: row.prep_time_minutes ?? 25,
    difficulty: row.difficulty,
    caloriesEstimate: row.calories_estimate,
    costTier: row.cost_tier,
    youtubeVideoId: row.youtube_video_id,
    instructions: Array.isArray(row.instructions) ? row.instructions : [],
    ingredients: [],
  };
}
