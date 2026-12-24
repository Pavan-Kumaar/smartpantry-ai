import "dotenv/config";
import { createAdminClient } from "../src/lib/supabase/server";

interface MealDbMeal {
  idMeal: string;
  strMeal: string;
  strCategory: string | null;
  strArea: string | null;
  strInstructions: string | null;
  strYoutube: string | null;
  [key: string]: string | null;
}

function normalizeIngredient(raw: string): string {
  return raw.trim().toLowerCase().replace(/\s+/g, " ");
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
    .map((line) => line.trim())
    .filter(Boolean);
}

async function fetchMealsByLetter(letter: string): Promise<MealDbMeal[]> {
  const res = await fetch(
    `https://www.themealdb.com/api/json/v1/1/search.php?f=${encodeURIComponent(letter)}`
  );
  if (!res.ok) return [];
  const data = (await res.json()) as { meals: MealDbMeal[] | null };
  return data.meals ?? [];
}

async function seed() {
  const supabase = createAdminClient();
  const letters = ["a", "b", "c", "s", "v"];
  const mealsById = new Map<string, MealDbMeal>();

  for (const letter of letters) {
    const meals = await fetchMealsByLetter(letter);
    for (const meal of meals) {
      mealsById.set(meal.idMeal, meal);
    }
  }

  console.log(`Fetched ${mealsById.size} unique meals from TheMealDB.`);

  for (const meal of mealsById.values()) {
    const instructions = splitInstructions(meal.strInstructions);
    const youtubeVideoId = extractYoutubeId(meal.strYoutube);

    const { data: recipeRow, error: recipeError } = await supabase
      .from("recipes")
      .upsert(
        {
          external_id: meal.idMeal,
          title: meal.strMeal,
          category: meal.strCategory ?? "General",
          cuisine: meal.strArea ?? null,
          prep_time_minutes: Math.max(15, instructions.length * 4),
          difficulty: instructions.length > 8 ? "Intermediate" : "Beginner",
          calories_estimate: 450,
          macros_json: { protein_g: 25, carbs_g: 45, fat_g: 18 },
          cost_tier: "$$",
          youtube_video_id: youtubeVideoId,
          instructions,
        },
        { onConflict: "external_id" }
      )
      .select("id")
      .single();

    if (recipeError || !recipeRow) {
      console.error(`Recipe upsert failed for ${meal.strMeal}:`, recipeError?.message);
      continue;
    }

    const pairs: Array<{ name: string; measure: string }> = [];
    for (let i = 1; i <= 20; i++) {
      const ing = meal[`strIngredient${i}`];
      const meas = meal[`strMeasure${i}`];
      if (ing && ing.trim().length > 0) {
        pairs.push({ name: normalizeIngredient(ing), measure: (meas ?? "").trim() });
      }
    }

    for (const pair of pairs) {
      const { data: ingRow, error: ingError } = await supabase
        .from("ingredients")
        .upsert(
          { normalized_name: pair.name, category: "pantry", synonyms: [] },
          { onConflict: "normalized_name" }
        )
        .select("id")
        .single();

      if (ingError || !ingRow) continue;

      await supabase.from("recipe_ingredients").upsert(
        {
          recipe_id: recipeRow.id,
          ingredient_id: ingRow.id,
          quantity_text: pair.measure || "to taste",
          is_optional: false,
        },
        { onConflict: "recipe_id,ingredient_id" }
      );
    }
  }

  console.log("Seeding complete.");
}

seed().catch((err) => {
  console.error(err);
  process.exit(1);
});