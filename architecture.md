# System Architecture: InternVantage

> **Document Status:** Updated & Synced (v2.0)
> **Product:** InternVantage (Team A-01, XIM University)
> **Stack:** Next.js (App Router, TypeScript) + Tailwind CSS + Framer Motion + Supabase (PostgreSQL + `pgvector`) + Google Gemini (`gemini-2.5-flash`)
> **Hosting:** Vercel Hobby Tier ($0/month)

---

## 1. High-Level Architecture & Hosting Decision

### Why Vercel Hobby (Free) Instead of Streamlit?
* **Streamlit Community Cloud** only executes Python/Streamlit scripts and **cannot host a Next.js / React TypeScript application**. Moving to Streamlit would require rewriting the entire frontend, API routes, RBAC middleware, and Together AI `design.md` UI from scratch in Python.
* **Selected Free Host — Vercel Hobby Tier ($0/month):** Native Next.js runtime, requires no credit card, serves both the React frontend and all `/api/*` serverless routes over HTTPS, and deploys in under 60 seconds via GitHub or `npx vercel --prod`.

```
[ Browser (Desktop / Mobile) — Together AI Dual-Surface UI + Framer Motion ]
         │  HTTPS (Vercel Hobby — Free)
         ▼
[ Next.js App Router (Frontend + Middleware + Serverless API Routes) ]
   ├── src/middleware.ts         (RBAC + approval_status === 'approved' gate)
   ├── /login                    (3-Option Portal: Register / User Sign In / Admin Sign In)
   ├── /admin                    (Authentication Requests Tab + Record Moderation)
   ├── /explorer                 (Dark-Navy Grounded RAG Copilot + White Benchmark Cards)
   ├── /charter                  (Week-1 Alignment Charter + AI Brief Tailor + @media print)
   ├── /skills                   (Pre-Day-1 Skill Checklist + AI 7-Day Prep Plan)
   ├── /contribute               (AI Quick-Dump Extractor + PII Redaction Diff + Intake)
   └── /api/*                    (Zod-validated serverless endpoints)
         │                                     │
         ▼                                     ▼
[ Supabase PostgreSQL + pgvector ]      [ Google Gemini API (@google/genai) ]
   ├── profiles (name, roll_no, status)    ├── gemini-2.5-flash (RAG Q&A, Tailor, Plan, PII Scrub)
   ├── senior_outcomes (private + vec)     └── text-embedding-004 (768-dim vectors)
   ├── senior_outcomes_public (VIEW)
   └── user_charters / user_skill_progress
```

*(Dual-Mode Resilience: When `NEXT_PUBLIC_SUPABASE_URL` is omitted from `.env.local`, the app runs in **Local Demo Mode** using `localStorage` + `seed_outcomes.ts`, preserving the full Register → Admin Approve → Student Login flow for live class demos.)*

---

## 2. Admin-Gated Authentication & Approval Sequence

```
New Student                 Next.js API (/api/auth/*)          Database (profiles)            Admin (/admin)
    │                                  │                                │                           │
    ├─ 1. Register (Name, Roll No,     │                                │                           │
    │     @stu.xim.edu.in, Password) ─▶│                                │                           │
    │                                  ├─ 2. Validate @stu.xim.edu.in   │                           │
    │                                  ├─ 3. INSERT (status='pending') ▶│                           │
    │◀─ 4. "Pending Admin Approval" ───┤                                │                           │
    │                                  │                                │                           │
    │                                  │                                │◀─ 5. Login as Admin ──────┤
    │                                  │                                │   (admin@xim.edu.in /     │
    │                                  │                                │    Admin@123)             │
    │                                  │                                │                           │
    │                                  │◀─ 6. PATCH /api/admin/auth-requests/[id] {approve} ────────┤
    │                                  ├─ 7. UPDATE status='approved' ─▶│                           │
    │                                  │                                │                           │
    ├─ 8. Sign In as User ────────────▶│                                │                           │
    │                                  ├─ 9. Verify status=='approved' ▶│                           │
    │◀─ 10. Issue Session Cookie ──────┤                                │                           │
```

---

## 3. Data & Privacy Isolation Boundary

To reconcile **Admin-verified onboarding** (requiring Student Name + Roll Number) with **Zero-PII Senior Anonymity**:
1. `full_name` and `roll_number` live **exclusively** in the `profiles` table, readable only by the owning user and `admin` (for the **Authentication Requests** tab).
2. `senior_outcomes_public` is a database `VIEW` that **never joins `profiles`** and physically omits `contributor_id`.
3. Every free-text field submitted via `/contribute` passes through Gemini + regex PII scrubbing (`[REDACTED]`) with a visible side-by-side redaction diff before storage.

---

## 4. API Surface Summary

| Endpoint | Method | Allowed Roles | Purpose |
| :--- | :--- | :--- | :--- |
| `/api/auth/register` | `POST` | Public | Validates `@stu.xim.edu.in`, creates `pending` user with Name + Roll No |
| `/api/auth/login` | `POST` | Public | Validates domain (`@stu.xim.edu.in` or `@xim.edu.in`), checks `approval_status === 'approved'`, sets session |
| `/api/auth/logout` | `POST` | Authenticated | Clears session cookie |
| `/api/admin/auth-requests` | `GET` | `admin` only | Lists `pending`, `approved`, and `rejected` student registrations |
| `/api/admin/auth-requests/[id]` | `PATCH` | `admin` only | Approves or rejects a student registration request |
| `/api/benchmarks` | `GET` | Approved Users | Queries `senior_outcomes_public` with 2-tier cold-start fallback |
| `/api/qa` | `POST` | Approved Users | Grounded Gemini RAG Q&A returning `{ answer, cited_records, is_refusal }` |
| `/api/charter` & `/api/charter/tailor` | `GET`/`POST` | Approved Users | Saves/loads Week-1 Charter & AI-tailors deliverables + 5 1:1 questions to project brief |
| `/api/skills` & `/api/skills/plan` | `GET`/`PATCH`/`POST` | Approved Users | Tracks Day-1 skills & generates 7-day AI micro-prep plan for unchecked gaps |
| `/api/outcomes` & `/api/intake/parse` | `POST` | `senior`, `admin` | AI-extracts fields from raw text, scrubs PII to `[REDACTED]`, publishes `[P]` record |