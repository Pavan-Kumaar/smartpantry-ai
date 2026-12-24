import { Suspense } from "react";
import { connection } from "next/server";
import { notFound } from "next/navigation";
import { getRecipeById } from "@/lib/recipes/source";
import { searchRecipeVideoId } from "@/lib/recipes/youtube";
import { CookingMode } from "@/components/cooking/CookingMode";

interface CookPageProps {
  params: Promise<{ recipeId: string }>;
}

async function RecipeCookLoader({ params }: CookPageProps) {
  await connection();
  const { recipeId } = await params;
  const recipe = await getRecipeById(decodeURIComponent(recipeId));

  if (!recipe) {
    notFound();
  }

  const rawInstructions: unknown = recipe.instructions;
  let parsedInstructions: unknown = rawInstructions;

  if (typeof rawInstructions === "string") {
    try {
      parsedInstructions = JSON.parse(rawInstructions);
    } catch {
      parsedInstructions = rawInstructions
        .split(/\r?\n+/)
        .map((line) => line.trim())
        .filter(Boolean);
    }
  }

  const steps = Array.isArray(parsedInstructions)
    ? parsedInstructions
        .map((item) => (typeof item === "string" ? item.trim() : ""))
        .filter((item): item is string => item.length > 0)
    : [];

  return (
    <CookingMode
      title={recipe.title}
      category={recipe.category ?? "General"}
      prepTimeMinutes={recipe.prepTimeMinutes}
      steps={steps}
      youtubeVideoId={
        recipe.youtubeVideoId ?? (await searchRecipeVideoId(recipe.title))
      }
    />
  );
}

export default function CookPage({ params }: CookPageProps) {
  return (
    <main className="min-h-screen bg-[#FAF8F4] py-6">
      <Suspense
        fallback={
          <div className="mx-auto max-w-3xl p-4 text-sm font-bold uppercase tracking-wider text-[#1E242B]">
            Loading cooking mode...
          </div>
        }
      >
        <RecipeCookLoader params={params} />
      </Suspense>
    </main>
  );
}
