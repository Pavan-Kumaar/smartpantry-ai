# SmartPantry AI — Copilot Engineering Rules

## Architecture & $0 Budget Guardrails
- **Framework:** Next.js (App Router), TypeScript, Tailwind CSS (mobile-first PWA) deployed on Vercel Hobby.
- **Database & Auth:** Supabase Free Tier (PostgreSQL) with Row-Level Security (RLS) enabled on all user tables.
- **Zero-Credit-Burn Rule:** NEVER suggest paid APIs (no OpenAI, no Google Cloud Vision, no paid speech APIs).
  - Recipe matching MUST be deterministic SQL / TypeScript ingredient-overlap scoring.
  - Image classification MUST run client-side in the browser using TensorFlow.js or Transformers.js.
  - Any external AI calls (e.g., Gemini Free Tier or local Ollama) are ONLY for edge-case substitutions or cooking Q&A and MUST check/store results in the Supabase `ai_cache` table using a normalized query hash.
- **Scope v1:** Do NOT implement voice recognition.

## Coding Conventions
- Use TypeScript strict mode. Avoid `any`.
- Keep UI components clean, responsive, and beginner-friendly.
- Always handle API rate limits (e.g., YouTube Data API v3) with graceful fallbacks to cached links or direct YouTube search URLs.
- Compress and resize uploaded images client-side on an HTML5 `<canvas>` before ML inference or Supabase Storage upload.

## Team Folder Boundaries
- `/src/app/(frontend)` & `/src/components/vision`: Member 1 (Frontend & Vision)
- `/src/lib/matching` & `/src/lib/substitutions`: Member 2 (Matching & AI)
- `/supabase` & `/src/app/api`: Member 3 (Backend & Data)
- `/src/lib/pantry`, `/src/lib/planner`, & `.github/workflows`: Member 4 (Pantry, Planner & DevOps)