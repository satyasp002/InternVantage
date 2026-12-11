# Dependencies & Risk Register: InternVantage

> **Document Status:** Updated & Synced (v2.0)
> **Product:** InternVantage (Team A-01, XIM University)
> **Hosting:** Vercel Hobby Tier (Free)

---

## 1. Technical & External Dependencies

| Dependency | Purpose | Tier / Cost | Fallback / Mitigation |
| :--- | :--- | :--- | :--- |
| **Vercel Hobby** | Free HTTPS hosting for Next.js frontend + serverless API routes | Free ($0/mo) | Localhost dev server (`npm run dev`) for offline backup |
| **Google Gemini API (`@google/genai`)** | `gemini-2.5-flash` for RAG Q&A, Charter Tailoring, 7-Day Prep Plan, and AI Intake/PII Scrubbing | Free Tier (AI Studio) | Automatic graceful fallback to Local Demo retrieval + regex PII scrubber if key missing or `429` |
| **Supabase (PostgreSQL + `pgvector`)** | Auth profiles (`pending`/`approved`), RLS anonymity views, and vector embeddings | Free Tier | Seamless **Local Demo Mode** (`localStorage` + `seed_outcomes.ts`) when env vars are unset |
| **`framer-motion`** | Spring tab transitions (`layoutId`), panel cross-fades, and tactile button micro-interactions | Open Source | CSS transitions + `prefers-reduced-motion` fallback |
| **`next/font/google`** | `Inter` (`400`/`500`) + `JetBrains Mono` (`400`/`500`) | Open Source | System sans (`Helvetica Neue`) & monospace (`Menlo`) fallbacks |
| **`zod`** | Strict server-side validation for auth domains (`@stu.xim.edu.in` / `@xim.edu.in`) and intake forms | Open Source | Client-side HTML5 + TypeScript validation |

---

## 2. Project Risk Register

| ID | Risk Description | Severity | Likelihood | Mitigation Strategy |
| :--- | :--- | :--- | :--- | :--- |
| **R-01** | **Senior Identity / PII Leakage:** Registration collects `full_name` and `roll_number`, risking accidental exposure in public benchmarks. | Critical | Low | `profiles` is never joined to `senior_outcomes_public`; 3-layer anonymity (Gemini + regex `[REDACTED]` scrubber, public view omitting `contributor_id`, and Supabase RLS). |
| **R-02** | **AI Hallucination / Generic HR Tips:** Gemini invents boilerplate career advice when asked out-of-scope questions. | High | Medium | Strict system prompt + `is_refusal` JSON gate + visible **Grounding Trace** tray showing exact `[S]`/`[P]` records fed to the model. |
| **R-03** | **Cold-Start Data Sparsity:** Target firm has `< 3` senior records, leaving first-years with empty screens. | High | High | Pre-seeded 15 `[S]` records across 5 MBA domains + automated **2-Tier Cold-Start Fallback** blending Cross-Firm Role Cluster benchmarks with `n = X` badges. |
| **R-04** | **Admin Approval Bottleneck:** New students wait too long in `pending` status if Admin doesn't check `/admin`. | Medium | Medium | Prominent `Pending Requests (N)` badge in Admin top nav; 1-click `APPROVE` action; seeded demo accounts for instant class walkthroughs. |
| **R-05** | **Hosting Platform Mismatch (Streamlit):** Attempting to deploy Next.js on Streamlit Community Cloud fails (Python-only). | High | Mitigated | Standardized on **Vercel Hobby Tier ($0/month)**, natively supporting Next.js App Router and serverless API routes. |
| **R-06** | **Gemini API Rate Limit (`429`) During Live Demo:** Free-tier quota hit during class presentation. | Medium | Low | Per-user daily query cap (20/day) + automatic fallback toast keeping all structured benchmarks, charter, and checklist features 100% functional. |