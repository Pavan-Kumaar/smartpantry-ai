"use client";

import { useState } from "react";
import { IngredientScanner } from "@/components/vision/IngredientScanner";
import { RecipeCard } from "@/components/cooking/RecipeCard";
import type { MealIntent, RecipeMatchCard } from "@/types/pantry-ui";

interface ApiRecipeItem {
  id: string;
  title: string;
  category?: string | null;
  cuisine?: string | null;
  prep_time_minutes?: number | null;
  difficulty?: string | null;
  calories_estimate?: number | null;
  cost_tier?: string | null;
  youtube_video_id?: string | null;
  instructions?: string[] | null;
  ingredients?: string[];
}

function normalizeDifficulty(
  raw?: string | null
): "Beginner" | "Intermediate" | "Advanced" {
  if (raw === "Intermediate" || raw === "Advanced") return raw;
  return "Beginner";
}

function normalizeCostTier(raw?: string | null): "$" | "$$" | "$$$" {
  if (raw === "$$" || raw === "$$$") return raw;
  return "$";
}

export default function HomePage() {
  const [ingredients, setIngredients] = useState<string[]>([
    "boneless chicken",
    "thick yogurt",
    "garam masala",
  ]);
  const [intent, setIntent] = useState<MealIntent>("any");
  const [recipes, setRecipes] = useState<RecipeMatchCard[]>([]);
  const [substitutions, setSubstitutions] = useState<Record<string, string>>({});
  const [isSearching, setIsSearching] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  async function handleSearch() {
    setIsSearching(true);
    setErrorMsg(null);

    try {
      const params = new URLSearchParams({
        ingredients: ingredients.join(","),
        intent,
      });
      const res = await fetch(`/api/recipes?${params.toString()}`);
      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error ?? "Failed to fetch recipes.");
      }

      const rawList: ApiRecipeItem[] = Array.isArray(data.recipes)
        ? data.recipes
        : [];
      const userSet = new Set(ingredients.map((i) => i.toLowerCase()));

      const mapped: RecipeMatchCard[] = rawList.map((item) => {
        const reqList = Array.isArray(item.ingredients) ? item.ingredients : [];
        const youHave = reqList.filter((ing) => userSet.has(ing.toLowerCase()));
        const missing = reqList.filter((ing) => !userSet.has(ing.toLowerCase()));
        const compatibilityScore =
          reqList.length > 0
            ? Math.round((youHave.length / reqList.length) * 100)
            : 0;

        return {
          id: item.id,
          title: item.title,
          category: item.category ?? "General",
          cuisine: item.cuisine,
          prepTimeMinutes: item.prep_time_minutes ?? 25,
          difficulty: normalizeDifficulty(item.difficulty),
          caloriesEstimate: item.calories_estimate ?? 420,
          costTier: normalizeCostTier(item.cost_tier),
          compatibilityScore,
          youHave,
          missing,
          youtubeVideoId: item.youtube_video_id,
          instructions: item.instructions ?? [],
        };
      });

      setRecipes(mapped);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Search failed.");
    } finally {
      setIsSearching(false);
    }
  }

  async function handleRequestSubstitute(ingredient: string) {
    try {
      const res = await fetch("/api/substitute", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ingredient }),
      });
      const data = await res.json();
      if (res.ok && data.substitution) {
        setSubstitutions((prev) => ({
          ...prev,
          [ingredient]: data.substitution,
        }));
      }
    } catch {
      // Keep UI responsive if a single swap fails
    }
  }

  return (
    <main className="mx-auto min-h-screen max-w-5xl space-y-6 p-4 text-[#1E242B]">
      <header className="border-b-2 border-[#1E242B] pb-3">
        <p className="text-xs font-bold uppercase tracking-widest text-[#1F6F43]">
          Zero-Credit-Burn Kitchen OS
        </p>
        <h1 className="text-3xl font-bold tracking-tight">SmartPantry AI</h1>
      </header>

      <IngredientScanner
        ingredients={ingredients}
        onChangeIngredients={setIngredients}
        intent={intent}
        onChangeIntent={setIntent}
        onSearch={handleSearch}
        isSearching={isSearching}
      />

      {errorMsg && (
        <p className="border-2 border-[#B43B2A] bg-white p-3 text-sm font-medium text-[#B43B2A]">
          {errorMsg}
        </p>
      )}

      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-bold uppercase tracking-wider">
            Matched Recipes ({recipes.length})
          </h2>
        </div>

        {recipes.length === 0 ? (
          <div className="border-2 border-dashed border-[#1E242B] bg-[#F4F1EA] p-6 text-center text-sm">
            Select your ingredients and click <strong>Find Recipes</strong> to see
            compatibility matches.
          </div>
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {recipes.map((recipe) => (
              <RecipeCard
                key={recipe.id}
                recipe={recipe}
                onRequestSubstitute={handleRequestSubstitute}
                substitutions={substitutions}
              />
            ))}
          </div>
        )}
      </section>
    </main>
  );
}