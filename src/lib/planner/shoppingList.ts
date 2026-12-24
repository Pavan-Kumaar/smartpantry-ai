export interface PlannedRecipeInput {
  day: string; // e.g. "Mon", "Tue"
  recipeId: string;
  title: string;
  ingredients: string[];
}

export interface ShoppingListItem {
  ingredient: string;
  neededForDays: string[];
  neededForRecipes: string[];
}

export function buildWeeklyShoppingList(
  plan: PlannedRecipeInput[],
  pantryIngredients: string[],
  substitutions: Record<string, string> = {}
): ShoppingListItem[] {
  const pantrySet = new Set(
    pantryIngredients.map((i) => i.trim().toLowerCase()).filter(Boolean)
  );

  const grouped = new Map<
    string,
    { days: Set<string>; recipes: Set<string> }
  >();

  for (const entry of plan) {
    for (const rawIng of entry.ingredients) {
      const normalized = rawIng.trim().toLowerCase();
      if (!normalized) continue;

      const effective = (substitutions[normalized] ?? normalized)
        .trim()
        .toLowerCase();

      if (pantrySet.has(effective) || pantrySet.has(normalized)) {
        continue;
      }

      const existing = grouped.get(effective) ?? {
        days: new Set<string>(),
        recipes: new Set<string>(),
      };
      existing.days.add(entry.day);
      existing.recipes.add(entry.title);
      grouped.set(effective, existing);
    }
  }

  return Array.from(grouped.entries())
    .map(([ingredient, meta]) => ({
      ingredient,
      neededForDays: Array.from(meta.days),
      neededForRecipes: Array.from(meta.recipes),
    }))
    .sort((a, b) => a.ingredient.localeCompare(b.ingredient));
}