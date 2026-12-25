"use client";

import { useState } from "react";
import { IngredientScanner } from "@/components/vision/IngredientScanner";
import { classifyIngredients } from "@/components/vision/classifyIngredients";
import { RecipeCard } from "@/components/cooking/RecipeCard";
import { ThemeToggle } from "@/components/theme/ThemeToggle";
import type { MealIntent, RecipeMatchCard } from "@/types/pantry-ui";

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
  const [hasSearched, setHasSearched] = useState(false);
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

      const list: RecipeMatchCard[] = Array.isArray(data.recipes)
        ? data.recipes
        : [];

      setRecipes(list);
      setHasSearched(true);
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
    <main className="mx-auto min-h-screen max-w-5xl space-y-6 p-4 text-ink">
      <header className="flex items-end justify-between gap-4 border-b-2 border-line pb-3">
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-brand">
            Zero-Credit-Burn Kitchen OS
          </p>
          <h1 className="text-3xl font-bold tracking-tight">SmartPantry AI</h1>
        </div>
        <ThemeToggle />
      </header>

      <IngredientScanner
        ingredients={ingredients}
        onChangeIngredients={setIngredients}
        intent={intent}
        onChangeIntent={setIntent}
        onSearch={handleSearch}
        isSearching={isSearching}
        onClassifyImage={classifyIngredients}
      />

      {errorMsg && (
        <p className="border-2 border-danger bg-surface p-3 text-sm font-medium text-danger">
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
          <div className="border-2 border-dashed border-line bg-paper p-6 text-center text-sm">
            {hasSearched ? (
              "No recipes matched those ingredients. Try adding a staple like chicken, rice, or tomato."
            ) : (
              <>
                Select your ingredients and click <strong>Find Recipes</strong> to
                see compatibility matches.
              </>
            )}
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
