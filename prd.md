# Product Requirements Document (PRD): InternVantage

> **Document Status:** Updated & Synced (v1.1)
> **Product:** InternVantage (Internship Conversion Intelligence Platform)
> **Team:** Team A-01, XIM University, Bhubaneswar
> **Companion Docs:** `mrd.md`, `trd.md`, `architecture.md`, `workflows.md`, `guardrails.md`, `design.md`

---

## 1. Product Vision & Scope

**InternVantage** is a campus-verified, AI-native internship conversion workspace that replaces fragmented senior anecdotes with structured PPO evaluation benchmarks, grounded RAG Q&A, Pre-Day-1 skill readiness checks, and editable Week-1 manager alignment charters.

### Explicit Out-of-Scope Exclusions (MVP Guardrails)
To keep focus strictly on **on-the-job PPO conversion (Domain A3)**, the MVP will **NOT** include:
* ❌ ATS Resume / CV Reviewers or Scorers.
* ❌ Summer Placement Interview Prep, Mock Interviewers, or Aptitude Quizzes.
* ❌ Contributor Leaderboards, gamified points, or public senior profiles.
* ❌ Corporate IT, Company VPN, or Corporate Email integrations.
* ❌ Confidential company file/deck uploaders.

---

## 2. User Roles & Admin-Gated Authentication

Access is strictly controlled via a **3-Option Login Portal (`/login`)** and an **Admin Approval Gate**:

1. **Register (New User):** Students register with **Full Name**, **Campus Email (`@stu.xim.edu.in`)**, **Roll Number**, **Cohort Role** (`first_year` or `senior`), and **Password**. Accounts start as `approval_status = 'pending'` and cannot log in until approved.
2. **Sign In as User:** Restricted to `@stu.xim.edu.in` emails with `approval_status = 'approved'`.
3. **Sign In as Admin:** Restricted to `@xim.edu.in` emails (seeded default: `admin@xim.edu.in` / `Admin@123`). Redirects to `/admin`.
4. **Admin Authentication Requests Tab (`/admin`):** Displays pending student registrations (Name, Email, Roll No., Role) with **Approve** and **Reject** actions. Student Name and Roll No. are isolated strictly for Admin verification and **never** exposed in public benchmarks.

---

## 3. Core MVP Features (P0 Requirements)

### Feature 1: Role Benchmark Explorer & Grounded "Ask Verified Seniors" (`/explorer`)
* **Structured Discovery:** Users filter by **Target Firm** and **Role Cluster** to view *Top Evaluation Criteria*, *Unwritten Rules*, and *Stage-Wise Pitfalls*.
* **2-Tier Cold-Start Fallback:** Displays exact sample-size badges (`n = X`) and evidence tags (`[P]` Primary Senior / `[S]` Secondary Benchmark). When `firm_n < 3`, automatically blends available firm records with Cross-Firm Role Cluster benchmarks and displays a transparent fallback banner.
* **Grounded RAG Copilot ("Ask Verified Seniors"):** Powered by Gemini (`gemini-2.5-flash`), synthesizes answers strictly from retrieved records with inline `[S]`/`[P]` citations and a collapsible **Grounding Trace**. Triggers a **hard refusal** on out-of-scope or generic HR prompts (e.g., dress code, salary).

### Feature 2: Week-1 Alignment Charter & 1:1 Questions Kit (`/charter`)
* **1-Page Editable Charter:** Pre-populates core deliverables, leadership success metrics, and mid-review checkpoints for the selected firm/role. Includes a **"Pre-Brief Discovery Mode"** toggle if the intern hasn't received their project brief yet.
* **AI Brief Tailoring:** Interns can paste 2–3 sentences about their actual project/team; Gemini tailors the deliverables and **5 manager 1:1 alignment questions** grounded in senior records.
* **Print-Safe PDF Export:** One-click **"Export / Print PDF"** triggers a clean white-paper `@media print` sheet (overriding dark mode for physical/PDF 1:1 handoff) plus a **"Copy Markdown"** option.

### Feature 3: Pre-Day-1 Skill Checklist (`/skills`)
* **Senior-Verified Skill List:** Loads required Day-1 skills for the selected role cluster.
* **Live Gap Highlighting:** Interns tick off skills they already possess; unchecked skills dynamically group into a **Day-1 Priority Gaps** section alongside a readiness progress bar.
* **AI 7-Day Prep Plan:** When 1+ skills are unchecked, interns can click **"Generate 7-Day Prep Plan"** for a focused micro-prep sprint targeting only their missing skills.

### Feature 4: Senior Outcome Intake Form (`/contribute` — `senior` & `admin` only)
* **Fast Structured Capture (`< 3 min`):** Captures Firm, Role Cluster, Domain, PPO Outcome, Evaluation Criteria, Unwritten Rules, Stage Pitfalls, Required Skills, and a recommended Week-1 1:1 question.
* **AI Quick Auto-Fill:** Seniors can paste one unstructured paragraph; Gemini extracts all structured fields automatically.
* **Hard Validation & 3-Layer Anonymity:** Refuses blank evaluation criteria (`400 Bad Request`). Runs automated Gemini + regex PII scrubbing to replace personal/manager names, emails, and roll numbers with `[REDACTED]` and shows a redaction preview before publishing live as `[P]`.

---

## 4. Acceptance Criteria (Mapped to S11 & Onboarding)

| Story / Flow | Given | When | Then |
| :--- | :--- | :--- | :--- |
| **Auth Gate** | A new student registers with `@stu.xim.edu.in`, Name, and Roll No. | They try to sign in before Admin approval | Login is blocked (`pending`); once Admin clicks **Approve** in `/admin`, student logs in cleanly. |
| **S11 Story 1 (Explorer)** | Approved First-Year selects Firm + Role | Page loads or user asks a question | Evaluation criteria & unwritten rules appear with `n = X` & `[S]`/`[P]` tags; generic HR prompts trigger hard refusal. |
| **S11 Stories 2 & 3 (Charter)** | Intern clicks **Build Charter** | They tailor/edit and click **Export PDF** | 1-page deliverable checklist + 5 tailored 1:1 questions load and print cleanly on a white background. |
| **S11 Story 4 (Intake)** | Approved Senior submits outcome | Criteria is blank OR contains manager name | Blank criteria is refused; manager name is scrubbed to `[REDACTED]` and published anonymously as `[P]`. |
| **S11 Story 5 (Skills)** | Intern opens Pre-Day-1 Skills | They check off mastered skills | Unchecked skills highlight live as **Day-1 Priorities** and persist across reload. |

---

## 5. Non-Functional Requirements

* **Privacy & Security:** 3-layer anonymity (PII scrubber, `senior_outcomes_public` view omitting `contributor_id`, and Supabase RLS). Secrets (`GEMINI_API_KEY`, `SUPABASE_SERVICE_ROLE_KEY`) remain strictly server-side.
* **Visual System (`design.md`):** Pure dark canvas (`#000000`), charcoal surface lifts (`#15181e`, `#1f232b`), `1px` hairlines (`#3b3d45`), zero drop shadows, `Inter` font, and strictly one module accent color per viewport.
* **Hosting & Demo Resilience:** Deployed free on **Vercel Hobby Tier** (`Next.js` + `Supabase` + `Gemini`), with an automatic **Local Demo Mode** fallback when environment keys are absent.

---

## 6. Phase 2 Roadmap (Post-MVP Validation — ≥40 Active Users)

1. **High-Impact Work Scorer:** Rates weekly intern tasks on leadership visibility vs. low-impact busywork.
2. **Stage Pitfall Alerts:** Timeline-triggered warnings from Week 1 through Mid-Review and Final Presentation.
3. **Company Culture Decoder:** Aggregated team etiquette, escalation speed, and communication norms by firm.