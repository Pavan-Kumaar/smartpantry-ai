export type MealIntent =
  | "any"
  | "salad"
  | "curry"
  | "quick-dinner"
  | "leftover-remix";

export interface RecipeMatchCard {
  id: string;
  title: string;
  category: string;
  cuisine?: string | null;
  prepTimeMinutes: number;
  difficulty: "Beginner" | "Intermediate" | "Advanced";
  caloriesEstimate: number;
  costTier: "$" | "$$" | "$$$";
  compatibilityScore: number; // 0 - 100
  youHave: string[];
  missing: string[];
  recommendedDressing?: string;
  expiringSaved?: string[];
  youtubeVideoId?: string | null;
  instructions?: string[];
}