# GUARDRAILS.md — Non-Negotiable Rules for InternVantage

> **Purpose:** Strict engineering, authentication, privacy, AI, and design constitution for **InternVantage** (Team A-01, XIM University). Every feature, API route, database query, and UI component MUST comply with these rules. If a prompt conflicts with this file, **this file wins**.

---

## 1. Product & Scope Guardrails (Hard Boundaries)

* **STAY STRICTLY IN DOMAIN A3 (On-the-Job PPO Conversion):** InternVantage helps first-year MBA interns align expectations before Day 1 and during Week 1 to convert a PPO.
* **DO NOT BUILD OUT-OF-SCOPE FEATURES:**
  * ❌ NO ATS Resume / CV Reviewer or Scorer.
  * ❌ NO Summer Placement Interview Prep, Mock Interviewers, or Aptitude Quizzes.
  * ❌ NO Contributor Leaderboards, points, or public senior profiles.
  * ❌ NO Corporate IT, Company VPN, or Corporate Email integrations.
  * ❌ NO File/Document Uploaders for confidential company decks or client data.
* **NO DEAD-END EMPTY STATES:** Always enforce the **2-Tier Cold-Start Fallback** in `/api/benchmarks` (`firm_n < 3` blends Cross-Firm Role Cluster benchmarks with `n = X` confidence badges).

---

## 2. Authentication, Domain & Admin-Approval Guardrails

* **STRICT EMAIL DOMAIN ENFORCEMENT:**
  * Student Registration & User Sign In MUST strictly require **`@stu.xim.edu.in`**.
  * Admin Sign In MUST strictly require **`@xim.edu.in`**.
* **MANDATORY ADMIN APPROVAL GATE:**
  * Every newly registered student (`full_name`, `email`, `roll_number`, `role`) MUST start with `approval_status = 'pending'`.
  * Users with `approval_status !== 'approved'` MUST be blocked from logging in and accessing `/explorer`, `/charter`, `/skills`, or `/contribute` at Middleware, API, and DB layers.
  * Only an authenticated `admin` (`admin@xim.edu.in` / `Admin@123`) can approve or reject requests via the **Authentication Requests** tab on `/admin`.
* **STRICT RBAC GATING:**
  * `first_year` users MUST NOT see `Contribute` or `Admin` links and MUST be blocked from `/contribute`, `/admin`, `POST /api/outcomes`, and `/api/admin/*`.
  * `senior` users MUST NOT see `Admin` links and MUST be blocked from `/admin` and `/api/admin/*`.

---

## 3. Privacy & Zero-PII Anonymity Guardrails (Zero-Tolerance)

* **IDENTITY ISOLATION:** `full_name` and `roll_number` collected during student onboarding are used **strictly** for Admin verification in `/admin`. They MUST NEVER be joined, queried, or displayed in `senior_outcomes_public`, `/explorer`, `/charter`, `/skills`, or RAG Q&A responses.
* **3-LAYER ANONYMITY ENFORCEMENT:**
  1. **Intake Layer:** Every `POST /api/outcomes` and `POST /api/intake/parse` request MUST pass through Gemini + regex PII scrubbing to replace personal names, manager names, emails, phone numbers, and roll numbers with `[REDACTED]`.
  2. **Database View Layer:** Public reads MUST query `public.senior_outcomes_public`—never raw `senior_outcomes`.
  3. **RLS Layer:** Block direct `SELECT` on `senior_outcomes` for non-admin roles.
* **REFUSE BLANK CRITERIA:** `POST /api/outcomes` MUST reject (`400 Bad Request`) any submission where `evaluation_criteria` is empty or blank.

---

## 4. AI, RAG & Evidence Grounding Guardrails

* **ZERO GENERIC HR ADVICE:** `/api/qa`, `/api/charter/tailor`, and `/api/skills/plan` MUST NEVER invent boilerplate career tips ungrounded in retrieved database records.
* **HARD REFUSAL:** If `0` records match or the prompt is out-of-scope (e.g., dress code, salary), `/api/qa` MUST set `is_refusal: true` and return a hard refusal without inventing advice.
* **MANDATORY CITATIONS:** Every benchmark view and RAG answer MUST display the verified record count (`n = X`) and evidence tag (`[P]` Primary Senior or `[S]` Secondary Benchmark).

---

## 5. UI, Motion & Engineering Guardrails (`design.md` Enforcement)

* **TOGETHER AI DUAL-SURFACE SYSTEM:** Alternate `#010120` dark-navy hero/AI bands with `#ffffff` white workspace/table bands, `1px solid #ebebeb` hairlines, `4px` (`rounded-sm`) corners, and **zero drop shadows** on standard cards.
* **TYPOGRAPHY LOCK:** Use `Inter` (`400`/`500`) for sentence-case headlines and body; use `JetBrains Mono` (`500`, uppercase) strictly for eyebrows, buttons, badges, and table headers.
* **GRADIENT RESTRAINT:** Reserve the `#fc4c02 → #ef2cc1 → #bdbbff` gradient strictly for hero atmospheric chrome and the `2px` AI-thinking shimmer bar—never on regular buttons or icons.
* **MOTION & ACCESSIBILITY:** Use `framer-motion` sliding `layoutId` indicators for tabs, `active:scale-[0.97]` press feedback on buttons, and respect `prefers-reduced-motion`.
* **PRINT-SAFE CHARTER EXPORT:** `/charter` MUST preserve the `@media print` white-paper override.
* **STACK & HOSTING LOCK:** Next.js (App Router, TypeScript) + Tailwind CSS + Framer Motion + Supabase + Gemini (`@google/genai`) + `zod`, hosted on **Vercel Hobby Tier (Free)**. Never expose `GEMINI_API_KEY` or `SUPABASE_SERVICE_ROLE_KEY` to the browser.