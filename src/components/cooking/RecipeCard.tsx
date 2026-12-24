"use client";

import Link from "next/link";
import type { RecipeMatchCard } from "@/types/pantry-ui";

interface RecipeCardProps {
  recipe: RecipeMatchCard;
  onRequestSubstitute?: (ingredient: string) => void;
  substitutions?: Record<string, string>;
}

export function RecipeCard({
  recipe,
  onRequestSubstitute,
  substitutions = {},
}: RecipeCardProps) {
  const scoreColor =
    recipe.compatibilityScore >= 75
      ? "bg-brand text-on-color"
      : recipe.compatibilityScore >= 45
        ? "bg-accent text-on-color"
        : "bg-danger text-on-color";

  return (
    <article className="flex flex-col justify-between border-2 border-line bg-paper p-4 text-ink shadow-[4px_4px_0_var(--shadow)]">
      <div>
        <div className="mb-2 flex items-start justify-between gap-2 border-b-2 border-line pb-2">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-ink/70">
              {recipe.category}
              {recipe.cuisine ? ` · ${recipe.cuisine}` : ""}
            </p>
            <h3 className="text-base font-bold leading-snug">{recipe.title}</h3>
          </div>
          <span
            className={`shrink-0 border border-line px-2 py-0.5 text-xs font-bold ${scoreColor}`}
          >
            {recipe.compatibilityScore}%
          </span>
        </div>

        <div className="mb-3 flex flex-wrap gap-2 text-xs font-medium">
          <span className="border border-line bg-surface px-2 py-0.5">
            {recipe.prepTimeMinutes} min
          </span>
          <span className="border border-line bg-surface px-2 py-0.5">
            {recipe.difficulty}
          </span>
          <span className="border border-line bg-surface px-2 py-0.5">
            ~{recipe.caloriesEstimate} kcal
          </span>
          <span className="border border-line bg-surface px-2 py-0.5">
            {recipe.costTier}
          </span>
        </div>

        {recipe.expiringSaved && recipe.expiringSaved.length > 0 && (
          <p className="mb-2 border border-brand bg-surface px-2 py-1 text-xs font-semibold text-brand">
            Saves expiring: {recipe.expiringSaved.join(", ")}
          </p>
        )}

        {recipe.recommendedDressing && (
          <p className="mb-2 border border-line bg-surface px-2 py-1 text-xs">
            <span className="font-bold uppercase">Dressing:</span>{" "}
            {recipe.recommendedDressing}
          </p>
        )}

        <div className="mb-2">
          <p className="mb-1 text-[11px] font-bold uppercase text-brand">
            You Have ({recipe.youHave.length})
          </p>
          <p className="text-xs">
            {recipe.youHave.length > 0 ? recipe.youHave.join(", ") : "None"}
          </p>
        </div>

        {recipe.missing.length > 0 && (
          <div className="mb-3">
            <p className="mb-1 text-[11px] font-bold uppercase text-danger">
              Missing ({recipe.missing.length})
            </p>
            <ul className="space-y-1">
              {recipe.missing.map((item) => (
                <li
                  key={item}
                  className="flex items-center justify-between gap-2 border border-line/30 bg-surface px-2 py-1 text-xs"
                >
                  <span>
                    {item}
                    {substitutions[item] ? (
                      <span className="ml-1 font-semibold text-brand">
                        → {substitutions[item]}
                      </span>
                    ) : null}
                  </span>
                  {onRequestSubstitute && !substitutions[item] && (
                    <button
                      type="button"
                      onClick={() => onRequestSubstitute(item)}
                      className="cursor-pointer border border-line bg-paper px-1.5 py-0.5 text-[10px] font-bold uppercase hover:bg-paper-muted"
                    >
                      Swap
                    </button>
                  )}
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>

      <Link
        href={`/cook/${encodeURIComponent(recipe.id)}`}
        className="mt-2 block border-2 border-line bg-ink px-3 py-2 text-center text-xs font-bold uppercase tracking-wider text-paper transition-colors hover:bg-ink-soft"
      >
        Start Cooking Mode
      </Link>
    </article>
  );
}