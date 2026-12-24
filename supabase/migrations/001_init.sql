CREATE TABLE public.ingredients (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    normalized_name text NOT NULL UNIQUE,
    category text,
    synonyms text[] NOT NULL DEFAULT '{}',
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.recipes (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    external_id text NOT NULL UNIQUE,
    title text NOT NULL,
    category text,
    cuisine text,
    prep_time_minutes integer,
    difficulty text,
    calories_estimate integer,
    macros_json jsonb,
    cost_tier text,
    youtube_video_id text,
    instructions text[] NOT NULL DEFAULT '{}',
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.recipe_ingredients (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    recipe_id uuid NOT NULL REFERENCES public.recipes (id) ON DELETE CASCADE,
    ingredient_id uuid NOT NULL REFERENCES public.ingredients (id) ON DELETE CASCADE,
    quantity_text text,
    is_optional boolean NOT NULL DEFAULT false,
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.substitutions (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    missing_ingredient_id uuid NOT NULL REFERENCES public.ingredients (id) ON DELETE CASCADE,
    substitute_name text NOT NULL,
    ratio text,
    notes text,
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.pantry_items (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id uuid NOT NULL REFERENCES auth.users (id) ON DELETE CASCADE,
    ingredient_id uuid NOT NULL REFERENCES public.ingredients (id) ON DELETE CASCADE,
    quantity_text text,
    expiry_date date,
    is_leftover boolean NOT NULL DEFAULT false,
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.meal_plans (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id uuid NOT NULL REFERENCES auth.users (id) ON DELETE CASCADE,
    planned_date date NOT NULL,
    meal_slot text NOT NULL,
    recipe_id uuid NOT NULL REFERENCES public.recipes (id) ON DELETE CASCADE,
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.ai_cache (
    query_hash text PRIMARY KEY,
    response_json jsonb NOT NULL,
    created_at timestamptz NOT NULL DEFAULT now()
);

CREATE FUNCTION public.set_updated_at()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN
    NEW.updated_at = pg_catalog.now();
    RETURN NEW;
END;
$$;

CREATE TRIGGER ingredients_set_updated_at
    BEFORE UPDATE ON public.ingredients
    FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TRIGGER recipes_set_updated_at
    BEFORE UPDATE ON public.recipes
    FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TRIGGER recipe_ingredients_set_updated_at
    BEFORE UPDATE ON public.recipe_ingredients
    FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TRIGGER substitutions_set_updated_at
    BEFORE UPDATE ON public.substitutions
    FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TRIGGER pantry_items_set_updated_at
    BEFORE UPDATE ON public.pantry_items
    FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TRIGGER meal_plans_set_updated_at
    BEFORE UPDATE ON public.meal_plans
    FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

ALTER TABLE public.ingredients ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.recipes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.recipe_ingredients ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.substitutions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.pantry_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.meal_plans ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ai_cache ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Public can read ingredients"
    ON public.ingredients FOR SELECT TO anon, authenticated
    USING (true);

CREATE POLICY "Public can read recipes"
    ON public.recipes FOR SELECT TO anon, authenticated
    USING (true);

CREATE POLICY "Public can read recipe ingredients"
    ON public.recipe_ingredients FOR SELECT TO anon, authenticated
    USING (true);

CREATE POLICY "Public can read substitutions"
    ON public.substitutions FOR SELECT TO anon, authenticated
    USING (true);

CREATE POLICY "Users manage their pantry items"
    ON public.pantry_items FOR ALL TO authenticated
    USING (auth.uid() = user_id)
    WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users manage their meal plans"
    ON public.meal_plans FOR ALL TO authenticated
    USING (auth.uid() = user_id)
    WITH CHECK (auth.uid() = user_id);

GRANT SELECT ON public.ingredients, public.recipes, public.recipe_ingredients, public.substitutions
    TO anon, authenticated;

GRANT SELECT, INSERT, UPDATE, DELETE ON public.pantry_items, public.meal_plans
    TO authenticated;

REVOKE ALL ON public.ai_cache FROM PUBLIC, anon, authenticated;
GRANT ALL ON public.ai_cache TO service_role;
