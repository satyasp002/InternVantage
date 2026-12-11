# Technical Requirements Document (TRD): InternVantage

> **Document Status:** Updated & Synced (v2.0)
> **Product:** InternVantage (Team A-01, XIM University)

---

## 1. Tech Stack & Free Hosting Specification

| Layer | Technology | Cost / Tier |
| :--- | :--- | :--- |
| **Framework** | Next.js 15+ (App Router, TypeScript) | Open Source |
| **Styling & Motion** | Tailwind CSS + `shadcn/ui` + `framer-motion` + `lucide-react` | Open Source |
| **Typography** | `Inter` (`400`, `500`) + `JetBrains Mono` (`400`, `500`) via `next/font/google` | Open Source |
| **Database & Vector Store** | Supabase (PostgreSQL + `pgvector`) + Local Demo Mode (`localStorage`) fallback | Free Tier |
| **AI / LLM** | Google Gemini API (`gemini-2.5-flash` + `text-embedding-004` via `@google/genai`) | Free Tier (AI Studio) |
| **Validation** | `zod` (strict request/response schema validation) | Open Source |
| **Hosting** | **Vercel Hobby Tier** (replaces Streamlit, which is Python-only) | **$0 / month (Free)** |

---

## 2. Database Schema (`supabase/migrations/001_init.sql`)

### `profiles` Table (Admin-Gated Onboarding)
```sql
CREATE TABLE public.profiles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  full_name TEXT NOT NULL,
  email TEXT UNIQUE NOT NULL,
  roll_number TEXT UNIQUE, -- Required for students (@stu.xim.edu.in); NULL for admin
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('first_year', 'senior', 'admin')),
  approval_status TEXT NOT NULL DEFAULT 'pending' CHECK (approval_status IN ('pending', 'approved', 'rejected')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  approved_at TIMESTAMPTZ,
  CONSTRAINT valid_email_domain CHECK (
    (role IN ('first_year', 'senior') AND email ILIKE '%@stu.xim.edu.in') OR
    (role = 'admin' AND email ILIKE '%@xim.edu.in')
  )
);
```

### Seeded Default Admin Account (MVP / Class Demo)
* **Email:** `admin@xim.edu.in`
* **Password:** `Admin@123` (hashed via `bcryptjs` / `crypto.scrypt` in DB; pre-seeded in both SQL seed and Local Demo Mode)
* **Role:** `admin`
* **Approval Status:** `approved`

### `senior_outcomes_public` View (Strict Anonymity)
* Queries `senior_outcomes WHERE is_pii_verified = true`.
* **MUST NOT** select `contributor_id` and **MUST NOT** join `profiles` (ensuring `full_name` and `roll_number` never leak to public benchmarks).

---

## 3. Authentication & Admin API Contracts

### `POST /api/auth/register`
* **Zod Schema:**
  * `full_name`: `z.string().min(2).max(100)`
  * `email`: `z.string().email().refine(e => e.toLowerCase().endsWith('@stu.xim.edu.in'), 'Must use @stu.xim.edu.in')`
  * `roll_number`: `z.string().min(3).max(20)`
  * `role`: `z.enum(['first_year', 'senior'])`
  * `password`: `z.string().min(8)`
* **Response (`201 Created`):** `{ status: "pending", message: "Registration submitted. Awaiting Admin approval." }`

### `POST /api/auth/login`
* **Zod Schema:**
  * `mode`: `z.enum(['user', 'admin'])`
  * `email`: `z.string().email()`
  * `password`: `z.string().min(1)`
* **Logic:**
  * `mode === 'user'`: requires `@stu.xim.edu.in` AND `approval_status === 'approved'`.
  * `mode === 'admin'`: requires `@xim.edu.in` AND `role === 'admin'`.
  * Returns `403 Forbidden` with `{ error: "PENDING_APPROVAL" }` if `approval_status === 'pending'`.
  * Returns `200 OK` and sets HTTP-only session cookie on success.

### `GET /api/admin/auth-requests` & `PATCH /api/admin/auth-requests/[id]`
* **Auth:** Requires `role === 'admin'`. Returns `403` otherwise.
* **`PATCH` Body:** `{ action: "approve" | "reject" }`
* **Response (`200 OK`):** Updated user record with `approval_status` and `approved_at`.

---

## 4. Live Gemini AI Endpoint Contracts (`gemini-2.5-flash`)

* **`POST /api/qa`:** Retrieves filtered records (with 2-tier fallback if `firm_n < 3`) and returns structured JSON `{ answer, cited_records, is_refusal, refusal_reason }`. Hard refusal on out-of-scope / generic HR prompts.
* **`POST /api/charter/tailor`:** Accepts `{ company, role, project_brief, senior_records }` and returns tailored deliverables, leadership success metrics, and 5 manager 1:1 questions.
* **`POST /api/skills/plan`:** Accepts `{ company, role, missing_skills, senior_records }` and returns a focused 7-day Day-1 priority ramp-up plan strictly for unchecked skills.
* **`POST /api/intake/parse`:** Accepts raw senior reflection text, extracts structured fields (`company`, `role`, `domain_cluster`, `ppo_outcome`, `ppo_criteria`, `unwritten_rules`, `stage_pitfalls`, `required_skills`), and returns `{ parsed_fields, redacted_items: [{ original, replacement }] }`.

---

## 5. Deployment Steps (Vercel Hobby — Free)
1. Push repository to GitHub (or run `npx vercel login && npx vercel --prod` from project root).
2. Add environment variables in **Vercel → Project Settings → Environment Variables**:
   * `GEMINI_API_KEY` (required for live AI features)
   * `NEXT_PUBLIC_SUPABASE_URL` & `SUPABASE_SERVICE_ROLE_KEY` (optional; falls back to Local Demo Mode if omitted)
3. Deploy to get a permanent free HTTPS URL (`https://internvantage.vercel.app`).