# InternVantage

**AI-Native Internship Conversion & Expectation Alignment Platform**

![InternVantage Logo](./public/logo.png)

---

## Overview

MBA students spend months preparing to crack summer internship interviews, yet enter Day 1 without a clear picture of the unwritten leadership criteria that decide Pre-Placement Offers (PPOs). **InternVantage** replaces fragmented one-off senior chats (`n = 1`) with an AI-native conversion workspace powered by **Google Gemini (`gemini-2.5-flash`)**, **Supabase (`pgvector`)**, and a curated **70-record benchmark dataset** across **30 Company × Role tracks** (`Systems`, `Strategy`, `Finance`, `Operations`, `Marketing`).

---

## Key Features

1. **Admin-Gated Onboarding & RBAC (`/login` & `/admin`)**
   - **3-Option Auth Portal:** Dedicated tabs for *Student Registration*, *Student Sign In*, and *Admin Sign In*.
   - **Approval Gate:** Newly registered users start in `pending` status and cannot log in until approved via the Admin **Authentication Requests** queue. Personal identifiers (name and roll number) are isolated strictly for Admin verification and are never exposed in public benchmarks.

2. **Role Benchmark Explorer & Grounded RAG Copilot (`/explorer`)**
   - **Structured Benchmarks:** Filter by `Category`, `Company`, and `Role` to inspect PPO evaluation criteria, unwritten rules, stage-wise pitfalls (*Week 1–2*, *Mid-Review*, *Final Review*), evaluation rubric weights, Day-1 tools/frameworks, and primary sources.
   - **2-Tier Cold-Start Fallback:** Automatically blends cross-firm role cluster records when a specific firm-role track has `n < 3` records, displaying exact sample sizes (`n = X`) and `[S]` (Secondary Benchmark) / `[P]` (Primary Senior) tags.
   - **Grounded "Ask Verified Seniors" Copilot (`POST /api/qa`):** Synthesizes answers strictly from retrieved records with clickable citations, a collapsible **Grounding Trace** drawer, and a **hard refusal gate** against generic HR hallucinations.

3. **Week-1 Alignment Charter & 1:1 Questions Kit (`/charter`)**
   - Pre-populates an editable 1-page Week-1 deliverable checklist and 5 role-specific manager 1:1 alignment questions.
   - **AI Brief Tailor (`POST /api/charter/tailor`):** Paste an internship project brief/JD to generate customized deliverables, success metrics, and sharper 1:1 questions grounded in firm rubric weights.
   - **Print-Safe PDF Export:** One-click white-paper `@media print` stylesheet for clean physical/PDF 1:1 handoff.

4. **Pre-Day-1 Skill Checklist & AI 7-Day Prep Plan (`/skills`)**
   - Interactive checklist of senior-verified skills and Day-1 tools/frameworks with live readiness tracking and dynamic **Day-1 Priority Gaps** highlighting.
   - **AI 7-Day Sprint Plan (`POST /api/skills/plan`):** Generates a focused 7-day ramp-up sprint targeting only unchecked skills.

5. **Senior Outcome Intake & Live PII Scrubber (`/contribute` — Seniors Only)**
   - **AI Quick-Dump Extractor (`POST /api/intake/parse`):** Paste 3–5 raw sentences to auto-populate structured fields while scrubbing personal/manager names, emails, and roll numbers to `[REDACTED]` with a live side-by-side PII Redaction Diff before publishing anonymously as `[P]`.

---

## Tech Stack

- **Framework:** Next.js (App Router) + TypeScript
- **Styling & Motion:** Tailwind CSS + Framer Motion (`Inter` & `JetBrains Mono`)
- **AI Engine:** Google Gemini (`gemini-2.5-flash` via `@google/genai`) with automatic Local Demo Fallback
- **Database & Vector Search:** Supabase (PostgreSQL + `pgvector` + Row-Level Security) with `localStorage` fallback
- **Validation:** Zod
- **Hosting:** Vercel Hobby Tier

---

## Local Setup

### Prerequisites
- **Node.js** `20.9+` (`node -v`)
- **npm** `10+`
- *(Optional)* A **Google AI Studio** API key (`GEMINI_API_KEY`) for live Gemini AI responses

### Quick Start

```bash
# 1. Clone the repository
git clone https://github.com/<your-username>/InternVantage.git
cd InternVantage

# 2. Install dependencies
npm install

# 3. Configure environment variables
cp .env.example .env.local
# Open .env.local and add your key:
# GEMINI_API_KEY=your_google_ai_studio_key

# 4. Run the development server
npm run dev
```

Open **[http://localhost:3000](http://localhost:3000)** in your browser.  
*(Note: If `.env.local` is omitted, the app automatically runs in **Local Fallback Mode** so every screen, workflow, and benchmark still functions out of the box.)*

---

## Demo Credentials (Pre-Seeded)

| Role | Email | Password | Access |
| :--- | :--- | :--- | :--- |
| **Admin** | `admin@xim.edu.in` | `Admin@123` | `/admin` (Approve/Reject registrations) + full access |
| **First-Year Intern (Approved)** | `intern@stu.xim.edu.in` | `Intern@123` | `/explorer`, `/charter`, `/skills` |
| **Second-Year Senior (Approved)** | `senior@stu.xim.edu.in` | `Senior@123` | `/explorer`, `/charter`, `/skills`, `/contribute` |

---

## Repository Structure

```text
├── public/
│   └── logo.png                  # InternVantage brand mark
├── src/
│   ├── app/                      # Next.js App Router pages & /api/* serverless routes
│   ├── components/               # Dual-surface UI & Framer Motion components
│   ├── data/                     # seed_outcomes.json (70 records across 30 tracks)
│   └── lib/                      # Storage abstraction, RBAC auth, PII scrubber, Gemini client
├── supabase/migrations/          # PostgreSQL + pgvector schema & RLS policies
└── *.md                          # Architecture, design system, product & guardrail specs
```

---

## Author

Built by **Satya Sidharth Padhy**

---

## License

MIT License — feel free to fork, adapt, and build on top of this project.