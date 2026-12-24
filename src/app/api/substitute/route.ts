import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getSubstitution } from "@/lib/substitutions/cache";

const substituteSchema = z.object({
  ingredient: z.string().trim().min(1).max(100),
});

export async function POST(request: NextRequest) {
  const body = await request.json().catch(() => null);
  const parsed = substituteSchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json(
      { error: "Provide a valid ingredient name." },
      { status: 400 }
    );
  }

  try {
    const suggestion = await getSubstitution(parsed.data.ingredient);
    if (!suggestion) {
      return NextResponse.json(
        { error: "No substitution found for this ingredient." },
        { status: 404 }
      );
    }

    return NextResponse.json({ substitution: suggestion });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unexpected error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}