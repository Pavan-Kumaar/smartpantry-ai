import { notFound } from "next/navigation";
import { cookies } from "next/headers";
import { createServerClient as createSupabaseServerClient } from "@supabase/ssr";
import { CookingMode } from "@/components/cooking/CookingMode";

interface CookPageProps {
  params: Promise<{ recipeId: string }>;
}

export default async function CookPage({ params }: CookPageProps) {
  const { recipeId } = await params;
  const cookieStore = await cookies();
  const supabase = createSupabaseServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll: () => cookieStore.getAll(),
        setAll: (cookiesToSet) => {
          cookiesToSet.forEach(({ name, value, options }) =>
            cookieStore.set(name, value, options)
          );
        },
      },
    }
  );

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
    <main className="min-h-screen bg-[#FAF8F4] py-6">
      <CookingMode
        title={recipe.title}
        category={recipe.category ?? "General"}
        prepTimeMinutes={recipe.prep_time_minutes ?? 25}
        steps={steps}
        youtubeVideoId={recipe.youtube_video_id}
      />
    </main>
  );
}