import { NextRequest, NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const category = searchParams.get("category")?.trim();
  const search = searchParams.get("search")?.trim();

  const supabase = await createServerSupabaseClient();

  let query = supabase.from("recipes").select(`
    id,
    external_id,
    title,
    category,
    cuisine,
    prep_time_minutes,
    difficulty,
    calories_estimate,
    macros_json,
    cost_tier,
    youtube_video_id,
    instructions,
    recipe_ingredients (
      quantity_text,
      is_optional,
      ingredients (
        id,
        normalized_name,
        category,
        synonyms
      )
    )
  `);

  if (category && category !== "any") {
    query = query.ilike("category", category);
  }
  if (search) {
    query = query.ilike("title", `%${search}%`);
  }

  const { data, error } = await query.order("title", { ascending: true }).limit(100);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ recipes: data ?? [] });
}