# Feature Workflows & RBAC State Machine: InternVantage

> **Document Status:** Updated & Synced (v2.0)
> **Product:** InternVantage (Internship Conversion Intelligence Platform)
> **Design System:** Together AI Dual-Surface (`#010120` dark navy + `#ffffff` white) + Framer Motion
> **Companion Docs:** `mrd.md`, `prd.md`, `trd.md`, `architecture.md`, `guardrails.md`, `design.md`

---

## 1. Role-Based Access Control (RBAC) Matrix

Every route, navigation item, and API endpoint enforces strict role **and** approval-status gating via `src/middleware.ts` and Supabase Row-Level Security (RLS).

| Route / Capability | `pending` / `rejected` | `first_year` (approved) | `senior` (approved) | `admin` | Unauthorized Behavior |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `/login` (3-Option Auth Portal) | Public | Redirects → `/explorer` | Redirects → `/contribute` | Redirects → `/admin` | Always accessible when logged out |
| `/explorer` (RAG Copilot + Benchmarks) | ❌ Blocked | ✅ Read | ✅ Read | ✅ Read | Redirects to `/login` with status notice |
| `/charter` (Week-1 Charter + AI Tailor) | ❌ Blocked | ✅ Own CRUD | ✅ Own CRUD | ✅ Own CRUD | Redirects to `/login` |
| `/skills` (Day-1 Skills + 7-Day AI Plan) | ❌ Blocked | ✅ Own CRUD | ✅ Own CRUD | ✅ Own CRUD | Redirects to `/login` |
| `/contribute` (AI Auto-Fill + Intake) | ❌ Blocked | ❌ Blocked | ✅ Create | ✅ Create | Hidden in Top Nav; direct URL redirects to `/explorer` |
| `/admin` (Auth Requests & Moderation) | ❌ Blocked | ❌ Blocked | ❌ Blocked | ✅ Full Access | Hidden in Top Nav; direct URL redirects to `/explorer` |
| `senior_outcomes` raw table (`contributor_id`) | ❌ Denied | ❌ Denied | ❌ Denied | ✅ Audit Only | Blocked at PostgreSQL RLS layer |

---

## 2. Workflow 0: 3-Option Login & Admin-Gated Onboarding (`/login`)

**UI:** Dark `#010120` header band with signature three-stop gradient accent transitioning into a crisp `#ffffff` auth card. A **3-Option Segmented Tab Rail** (`REGISTER` | `USER SIGN IN` | `ADMIN SIGN IN`) uses a `framer-motion` sliding spring indicator (`layoutId`) and cross-fades panels smoothly.

### Option A: Register (New User — `@stu.xim.edu.in`)
1. User clicks `REGISTER` and fills in **Full Name**, **Campus Email (`@stu.xim.edu.in`)**, **Roll Number**, **Cohort Role** (`first_year` / `senior`), and **Password**.
2. `POST /api/auth/register` validates the `@stu.xim.edu.in` domain and creates the account with `approval_status = 'pending'`.
3. Confirmation card displays: *"Registration submitted. Your account is pending Admin verification."* User cannot log in yet.

### Option B: Sign In as User (`@stu.xim.edu.in`)
1. User clicks `USER SIGN IN`, enters credentials, and clicks `SIGN IN` (tactile `active:scale-[0.97]` press).
2. `POST /api/auth/login` verifies `@stu.xim.edu.in` and `approval_status === 'approved'`.
   * `pending` → blocked with `#fffbeb` / `#d97706` warning banner.
   * `rejected` → blocked with `#fef2f2` / `#dc2626` error banner.
   * `approved` → redirects `first_year` to `/explorer` and `senior` to `/contribute`.

### Option C: Sign In as Admin (`@xim.edu.in`)
1. Admin clicks `ADMIN SIGN IN`, enters `admin@xim.edu.in` / `Admin@123`, and clicks `SIGN IN AS ADMIN`.
2. Verified `@xim.edu.in` admin is redirected directly to `/admin` (**Authentication Requests** tab).

---

## 3. Workflow 1: Role Benchmark Explorer & Grounded RAG Copilot (`/explorer`)
* **Top Band (`#010120` dark):** Prominent **"Ask Verified Seniors"** AI Copilot input + Firm/Role filters + `#c8f6f9` mint CTA (`ASK VERIFIED SENIORS`). While Gemini runs, a `2px` orange-magenta-periwinkle shimmer glides across the top border.
* **Grounding Trace:** Collapsible `code-editor-mockup` tray (`JetBrains Mono`) displays the exact `[S]`/`[P]` records fed to Gemini. Out-of-scope prompts (e.g., dress code) trigger a visible red **Guardrail Refusal** banner.
* **Main Band (`#ffffff` white):** 3-column structured benchmark cards (`Evaluation Criteria`, `Unwritten Rules`, `Stage Pitfalls`) + mint/periwinkle stat tiles (`n = X` confidence and 2-tier cold-start fallback notice when `firm_n < 3`).

---

## 4. Workflow 2: Week-1 Alignment Charter & AI Brief Tailor (`/charter`)
* **Flow:** Intern clicks `BUILD CHARTER`, optionally pastes 2–3 sentences about their project brief, and clicks `TAILOR CHARTER WITH AI` (triggers `2px` gradient shimmer + `POST /api/charter/tailor`).
* Intern edits deliverables, pins 5 tailored manager 1:1 questions, and clicks `EXPORT PDF` (`window.print()` with `@media print` white-paper stylesheet).

---

## 5. Workflow 3: Pre-Day-1 Skill Checklist & 7-Day AI Prep Plan (`/skills`)
* **Flow:** Intern ticks off mastered skills (animated check + smooth readiness bar fill in `#c8f6f9` mint tile). Unchecked skills dynamically group into **Day-1 Priority Gaps**.
* Clicking `GENERATE 7-DAY PREP PLAN` calls `POST /api/skills/plan` and reveals a focused 7-day sprint plan strictly for those missing skills.

---

## 6. Workflow 4: Senior Outcome Intake & AI Auto-Fill (`/contribute` — `senior`/`admin` only)
* **Top Band (`#010120` dark):** Senior pastes a messy 3-sentence reflection and clicks `EXTRACT & SCRUB PII` (`POST /api/intake/parse`).
* **Live PII Diff & Publish (`#ffffff` white):** All structured fields auto-populate and a highlighted `#fffbeb` **PII Scrubbed** diff shows every redacted name/manager name (`[REDACTED]`). Blank evaluation criteria are refused (`400`). Submitting publishes anonymously as `[P]` without ever attaching `full_name` or `roll_number`.

---

## 7. Workflow 5: Admin Screen — Authentication Requests (`/admin` — `admin` only)
* **Tab 1 — Authentication Requests (Default):** Together AI-style white data table with `#ebebeb` `JetBrains Mono` uppercase headers (`NAME`, `EMAIL`, `ROLL NO`, `ROLE`, `STATUS`, `ACTIONS`) and sliding filter pills (`PENDING`, `APPROVED`, `REJECTED`).
  * Clicking `APPROVE` (`#059669`) calls `PATCH /api/admin/auth-requests/[id]` (`{ action: "approve" }`), immediately unlocking login for that student.
  * Clicking `REJECT` (`#dc2626`) sets `approval_status = 'rejected'`.
* **Tab 2 — Record Moderation:** Allows Admin to hide any flagged senior outcome record (`is_pii_verified = false`).