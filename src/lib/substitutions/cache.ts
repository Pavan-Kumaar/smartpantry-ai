import { createHash } from "node:crypto";
import { createAdminClient } from "@/lib/supabase/server";
import { normalizeIngredient } from "@/lib/matching/normalize";

export interface SubstitutionSuggestion {
  missingIngredient: string;
  substituteName: string;
  ratio: string;
  notes: string;
  source: "curated" | "ai_cache" | "gemini_free_tier";
}

function buildQueryHash(normalizedIngredient: string): string {
  return createHash("sha256")
    .update(`sub:${normalizedIngredient}`)
    .digest("hex");
}

export async function getSubstitution(
  rawIngredient: string
): Promise<SubstitutionSuggestion | null> {
  const normalized = normalizeIngredient(rawIngredient);
  if (!normalized) return null;

  const supabase = createAdminClient();

  // 1. Check curated substitutions table first ($0)
  const { data: ingRow } = await supabase
    .from("ingredients")
    .select("id")
    .eq("normalized_name", normalized)
    .maybeSingle();

  if (ingRow?.id) {
    const { data: curated } = await supabase
      .from("substitutions")
      .select("substitute_name, ratio, notes")
      .eq("missing_ingredient_id", ingRow.id)
      .limit(1)
      .maybeSingle();

    if (curated) {
      return {
        missingIngredient: normalized,
        substituteName: curated.substitute_name,
        ratio: curated.ratio ?? "1:1",
        notes: curated.notes ?? "",
        source: "curated",
      };
    }
  }

  // 2. Check ai_cache by SHA-256 hash ($0)
  const queryHash = buildQueryHash(normalized);
  const { data: cached } = await supabase
    .from("ai_cache")
    .select("response_json")
    .eq("query_hash", queryHash)
    .maybeSingle();

  if (cached?.response_json && typeof cached.response_json === "object") {
    const parsed = cached.response_json as Record<string, string>;
    if (parsed.substituteName) {
      return {
        missingIngredient: normalized,
        substituteName: parsed.substituteName,
        ratio: parsed.ratio ?? "1:1",
        notes: parsed.notes ?? "",
        source: "ai_cache",
      };
    }
  }

  // 3. Fallback: Gemini Free Tier (only on cache miss, then saved permanently)
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return null;

  const prompt = `Suggest ONE common home-cooking substitute for "${normalized}". Respond strictly as JSON: {"substituteName":"...","ratio":"...","notes":"..."}. Keep notes under 15 words.`;

  const res = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${encodeURIComponent(apiKey)}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: { responseMimeType: "application/json" },
      }),
    }
  );

  if (!res.ok) return null;

  const payload = (await res.json()) as {
    candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
  };
  const text = payload.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!text) return null;

  const aiResult = JSON.parse(text) as {
    substituteName?: string;
    ratio?: string;
    notes?: string;
  };
  if (!aiResult.substituteName) return null;

  const storedPayload = {
    substituteName: aiResult.substituteName,
    ratio: aiResult.ratio ?? "1:1",
    notes: aiResult.notes ?? "",
  };

  await supabase.from("ai_cache").upsert(
    {
      query_hash: queryHash,
      response_json: storedPayload,
    },
    { onConflict: "query_hash" }
  );

  return {
    missingIngredient: normalized,
    ...storedPayload,
    source: "gemini_free_tier",
  };
}