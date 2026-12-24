import { Suspense } from "react";
import { connection } from "next/server";
import { notFound } from "next/navigation";
import { createAdminClient } from "@/lib/supabase/server";
import { CookingMode } from "@/components/cooking/CookingMode";

interface CookPageProps {
  params: Promise<{ recipeId: string }>;
}

async function RecipeCookLoader({ params }: CookPageProps) {
  await connection();
  const { recipeId } = await params;
  const supabase = createAdminClient();

  const { data: recipe, error } = await supabase
    .from("recipes")
    .select(
      "id, title, category, prep_time_minutes, instructions, youtube_video_id"
    )
    .eq("id", recipeId)
    .single();

  if (error || !recipe) {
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
      prepTimeMinutes={recipe.prep_time_minutes ?? 25}
      steps={steps}
      youtubeVideoId={recipe.youtube_video_id}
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