# Market Requirements Document (MRD): InternVantage

> **Document Status:** Updated & Synced (v1.1)
> **Product:** InternVantage (Internship Conversion Intelligence Platform)
> **Team:** Team A-01, XIM University, Bhubaneswar
> **Domain:** A3 — Preparing for the Internship Itself (On-the-Job PPO Conversion)

---

## 1. Executive Summary

Every summer, MBA students spend months preparing to crack internship interviews, yet enter Day 1 blind to the unwritten leadership criteria that determine whether they convert a Pre-Placement Offer (PPO). **InternVantage** is a two-sided, campus-verified internship conversion intelligence platform that aggregates anonymized senior outcomes into structured role benchmarks, grounded AI Q&A, Pre-Day-1 skill gap checklists, and editable Week-1 manager alignment charters.

---

## 2. Market Problem & Primary Research Evidence

Primary research conducted by Team A-01 across XIM University (**30 first-year MBA surveys `F-01–F-30`** and **12 senior PPO convert interviews `S-01–S-12`**) identified three core market failures:

1. **Severe Early-Stage Role Ambiguity:** **24 of 30 first-year students (80%)** could not name stage-wise internship pitfalls or locate reliable guidance beyond one-off informal chats with a single senior (`n = 1`).
2. **Ineffective Onboarding & Status-Update Traps:** Standard company onboarding covers HR compliance and tools—not leadership evaluation bars. Weekly manager syncs often default to polite status updates, causing interns to spend their critical first 2–3 weeks on low-visibility tasks.
3. **Senior Supply Friction & Privacy Fear:** Second-year seniors hesitate to share candid evaluation truths in public forums or group chats due to corporate NDAs, manager identification risk, and repetitive DM fatigue.

---

## 3. Target Market & Sizing (TAM / SAM / SOM)

| Market Tier | Definition | Estimated Size | Basis |
| :--- | :--- | :--- | :--- |
| **TAM (Expansion)** | Annual summer MBA interns across India's Top 100 B-Schools | **40,000+ students / year** | National MBA summer placement cohorts |
| **SAM (Beachhead Campus)** | XIM University first-year MBA cohort affected by role ambiguity | **288 students** (80% of 360) | Primary survey (`24/30 = 80%` affected) |
| **Reachable Term Cohort** | Students reachable via campus channels before summer internships | **180 students** (50% of 360) | Campus placement & batch outreach |
| **SOM (MVP Adoption Target)** | Conservative 1/3 early adoption of reachable cohort | **60+ active first-year users** | MVP launch target |

---

## 4. Target Personas

### Persona 1: First-Year MBA Intern (`first_year`, `@stu.xim.edu.in`)
* **Goal:** Walk into Day 1 prepared, align on leadership deliverables in Week 1, and maximize PPO conversion odds.
* **Pain Points:** Contradictory advice from individual seniors, uncertainty about what to ask in the first manager 1:1, and blind spots in Day-1 technical/analytical skills.

### Persona 2: Second-Year Senior (`senior`, `@stu.xim.edu.in`)
* **Goal:** Pay it forward to juniors once without answering 20 repetitive WhatsApp DMs or risking personal/manager exposure.
* **Pain Points:** Fear of NDA/identity leaks and reluctance to fill out long, tedious forms.

### Persona 3: Campus Administrator (`admin`, `@xim.edu.in`)
* **Goal:** Ensure only verified campus students access proprietary campus intelligence and maintain data hygiene/anonymity.
* **Needs:** Simple **Authentication Requests** approval queue (verifying student Name, Roll No., and `@stu.xim.edu.in` email) and record moderation controls.

---

## 5. Competitive Landscape & Differentiation

| Alternative | Strengths | Key Gaps | InternVantage Advantage |
| :--- | :--- | :--- | :--- |
| **1-on-1 Senior WhatsApp / Calls** | High trust, campus-specific | Isolated sample (`n = 1`), biased by one manager, unscalable | Aggregates multiple verified seniors (`n = X`), structured by stage |
| **Fishbowl / Blind / Reddit** | Candid, anonymous | Unverified strangers, noisy, not Indian B-school PPO-focused | Campus-verified (`@stu.xim.edu.in` + Admin approval), strictly grounded |
| **Glassdoor / AmbitionBox** | Large company database | Focused on interview prep & salaries, not on-the-job PPO execution | Built exclusively for Pre-Day-1 & Week-1 on-the-job execution |
| **Generic AI Chatbots (ChatGPT)** | Instant responses | Hallucinates generic HR advice (*"dress well, be proactive"*) | Grounded RAG strictly over verified records with hard refusal gate |

---

## 6. Go-To-Market & Cold-Start Strategy

1. **Zero-Cold-Start Day-1 Launch:** Pre-seed the platform with **15 structured `[S]` (Secondary Benchmark) records** across core MBA domains (Product Management, Management Consulting, FMCG Sales & Marketing, Corporate Finance, Operations) and apply a **2-Tier Cold-Start Fallback** (`firm_n < 3` blends Cross-Firm Role Cluster benchmarks).
2. **Campus QR Senior Intake Drive:** Promote a `< 3-minute` AI-assisted intake form where seniors paste a quick reflection, verify automatic `[REDACTED]` PII scrubbing, and publish anonymously (`[P]`).
3. **Zero-Cost Distribution:** Hosted on **Vercel Hobby Tier ($0/month)** with zero corporate IT/VPN dependency—accessible from any student browser.

---

## 7. Business Objectives & Success Metrics

| Metric Category | Metric | Target | Measurement Method |
| :--- | :--- | :--- | :--- |
| **North Star (Lagging)** | PPO Conversion Lift | **+25% vs. non-users** | Post-summer cohort survey |
| **Activation (Leading)** | Week-1 Expectation Alignment | **80% of active users** | Week-1 Charter creation & PDF export telemetry |
| **Adoption (Leading)** | Active First-Year Users | **60+ students** | Unique approved users completing ≥1 benchmark or skill check |
| **Supply (Leading)** | Verified Anonymized Records | **20+ records** | Published, PII-scrubbed entries (seeded + organic) |