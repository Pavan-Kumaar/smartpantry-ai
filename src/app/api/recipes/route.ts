import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { rankRecipes } from "@/lib/matching/scorer";
import { loadRecipeCandidates, type SourceRecipe } from "@/lib/recipes/source";
import type { RecipeMatchCard } from "@/types/pantry-ui";

const querySchema = z.object({
  ingredients: z
    .string()
    .max(2000)
    .transform((value) =>
      value
        .split(",")
        .map((item) => item.trim())
        .filter(Boolean)
        .slice(0, 40)
    ),
  intent: z
    .enum(["any", "salad", "curry", "quick-dinner", "leftover-remix"])
    .catch("any"),
});

function normalizeDifficulty(raw: string | null): RecipeMatchCard["difficulty"] {
  return raw === "Intermediate" || raw === "Advanced" ? raw : "Beginner";
}

function normalizeCostTier(raw: string | null): RecipeMatchCard["costTier"] {
  return raw === "$$" || raw === "$$$" ? raw : "$";
}

export async function GET(request: NextRequest) {
  const parsed = querySchema.safeParse({
    ingredients: request.nextUrl.searchParams.get("ingredients") ?? "",
    intent: request.nextUrl.searchParams.get("intent") ?? "any",
  });

  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid search parameters." }, { status: 400 });
  }

  const { ingredients, intent } = parsed.data;
  if (ingredients.length === 0) {
    return NextResponse.json({ error: "Add at least one ingredient." }, { status: 400 });
  }

  try {
    const { recipes, source } = await loadRecipeCandidates(ingredients, intent);
    const ranked = rankRecipes(ingredients, recipes, intent).slice(0, 30);

    const cards: RecipeMatchCard[] = ranked.map((scored) => {
      const recipe = scored.recipe as SourceRecipe;
      return {
        id: recipe.id,
        title: recipe.title,
        category: recipe.category,
        cuisine: recipe.cuisine,
        prepTimeMinutes: recipe.prepTimeMinutes,
        difficulty: normalizeDifficulty(recipe.difficulty),
        caloriesEstimate: recipe.caloriesEstimate ?? 420,
        costTier: normalizeCostTier(recipe.costTier),
        compatibilityScore: scored.compatibilityScore,
        youHave: scored.youHave,
        missing: scored.missing,
        recommendedDressing: scored.recommendedDressing,
        youtubeVideoId: recipe.youtubeVideoId,
        instructions: recipe.instructions,
      };
    });

    return NextResponse.json({ recipes: cards, source });
  } catch (err) {
    console.error("[recipes] search failed:", err);
    return NextResponse.json({ error: "Failed to load recipes." }, { status: 500 });
  }
}
