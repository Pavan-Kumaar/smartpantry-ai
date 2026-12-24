export type ExpiryStatus = "expired" | "expiring-soon" | "fresh" | "unknown";

export interface PantryExpiryItem {
  ingredient: string;
  expiresAt?: string | null; // ISO date string YYYY-MM-DD
}

export interface ClassifiedExpiryItem {
  ingredient: string;
  status: ExpiryStatus;
  daysRemaining: number | null;
}

export function classifyExpiry(
  expiresAt?: string | null,
  now = new Date()
): { status: ExpiryStatus; daysRemaining: number | null } {
  if (!expiresAt) {
    return { status: "unknown", daysRemaining: null };
  }

  const target = new Date(expiresAt);
  if (Number.isNaN(target.getTime())) {
    return { status: "unknown", daysRemaining: null };
  }

  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const startOfTarget = new Date(
    target.getFullYear(),
    target.getMonth(),
    target.getDate()
  );

  const msPerDay = 1000 * 60 * 60 * 24;
  const daysRemaining = Math.round(
    (startOfTarget.getTime() - startOfToday.getTime()) / msPerDay
  );

  if (daysRemaining < 0) {
    return { status: "expired", daysRemaining };
  }
  if (daysRemaining <= 3) {
    return { status: "expiring-soon", daysRemaining };
  }
  return { status: "fresh", daysRemaining };
}

export function prioritizeExpiringIngredients(
  items: PantryExpiryItem[],
  now = new Date()
): ClassifiedExpiryItem[] {
  return items
    .map((item) => {
      const { status, daysRemaining } = classifyExpiry(item.expiresAt, now);
      return {
        ingredient: item.ingredient.trim().toLowerCase(),
        status,
        daysRemaining,
      };
    })
    .sort((a, b) => {
      const rank = (s: ExpiryStatus) =>
        s === "expiring-soon" ? 0 : s === "fresh" ? 1 : s === "unknown" ? 2 : 3;
      const diff = rank(a.status) - rank(b.status);
      if (diff !== 0) return diff;
      return (a.daysRemaining ?? 999) - (b.daysRemaining ?? 999);
    });
}

export function computeExpiryBoost(
  recipeIngredients: string[],
  classifiedPantry: ClassifiedExpiryItem[]
): { boost: number; savedIngredients: string[] } {
  const expiringSet = new Set(
    classifiedPantry
      .filter((i) => i.status === "expiring-soon")
      .map((i) => i.ingredient)
  );

  const savedIngredients = recipeIngredients
    .map((ing) => ing.trim().toLowerCase())
    .filter((ing) => expiringSet.has(ing));

  const uniqueSaved = Array.from(new Set(savedIngredients));
  const boost = Math.min(25, uniqueSaved.length * 10);

  return { boost, savedIngredients: uniqueSaved };
}