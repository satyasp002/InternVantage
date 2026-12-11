---
version: 2.0
name: InternVantage-TogetherAI-Design-System
base: Together-AI-design-analysis
description: "An AI-native conversion intelligence workspace for InternVantage (XIM University) adapted from Together AI's design language. Alternates between deep midnight-navy AI hero/copilot bands (#010120) and crisp pure-white workspace/table bands (#ffffff), paired with Inter (weights 400/500) for sentence-case display & body and JetBrains Mono (weight 500, uppercase) for technical eyebrows, buttons, and table headers. Features a single three-stop brand gradient (#fc4c02 → #ef2cc1 → #bdbbff) for hero chrome and AI-loading shimmers, plus tactile spring tab transitions and click micro-interactions."

colors:
  primary: "#000000"
  on-primary: "#ffffff"
  ink: "#000000"
  body: "#666666"
  body-muted: "#959494"
  hairline: "#ebebeb"
  hairline-dark: "#26263a"
  canvas: "#ffffff"
  canvas-dark: "#010120"
  surface-dark-soft: "#181a30"
  surface-dark-hover: "#252842"
  on-dark: "#ffffff"
  on-dark-muted: "#a5a7bc"

  # Signature Together AI Accents
  accent-orange: "#fc4c02"
  accent-magenta: "#ef2cc1"
  accent-periwinkle: "#bdbbff"
  accent-mint: "#c8f6f9"

  # Semantic Status Tokens (Admin Approval, Citations & Guardrails)
  semantic-success: "#059669"
  semantic-success-bg: "#ecfdf5"
  semantic-warning: "#d97706"
  semantic-warning-bg: "#fffbeb"
  semantic-error: "#dc2626"
  semantic-error-bg: "#fef2f2"

typography:
  display-xxl:
    fontFamily: "Inter, -apple-system, BlinkMacSystemFont, 'Helvetica Neue', sans-serif"
    fontSize: 56px
    fontWeight: 500
    lineHeight: 62px
    letterSpacing: -1.68px
  display-xl:
    fontFamily: "Inter, -apple-system, BlinkMacSystemFont, 'Helvetica Neue', sans-serif"
    fontSize: 40px
    fontWeight: 500
    lineHeight: 48px
    letterSpacing: -0.8px
  display-lg:
    fontFamily: "Inter, -apple-system, BlinkMacSystemFont, 'Helvetica Neue', sans-serif"
    fontSize: 28px
    fontWeight: 500
    lineHeight: 33px
    letterSpacing: -0.42px
  display-md:
    fontFamily: "Inter, -apple-system, BlinkMacSystemFont, 'Helvetica Neue', sans-serif"
    fontSize: 22px
    fontWeight: 500
    lineHeight: 26px
    letterSpacing: -0.22px
  body-lg:
    fontFamily: "Inter, -apple-system, BlinkMacSystemFont, 'Helvetica Neue', sans-serif"
    fontSize: 18px
    fontWeight: 400
    lineHeight: 25px
    letterSpacing: -0.18px
  body-md:
    fontFamily: "Inter, -apple-system, BlinkMacSystemFont, 'Helvetica Neue', sans-serif"
    fontSize: 16px
    fontWeight: 400
    lineHeight: 22.4px
    letterSpacing: -0.16px
  body-md-strong:
    fontFamily: "Inter, -apple-system, BlinkMacSystemFont, 'Helvetica Neue', sans-serif"
    fontSize: 16px
    fontWeight: 500
    lineHeight: 22.4px
    letterSpacing: -0.16px
  caption:
    fontFamily: "Inter, -apple-system, BlinkMacSystemFont, 'Helvetica Neue', sans-serif"
    fontSize: 14px
    fontWeight: 400
    lineHeight: 19.6px
  mono-caps-button:
    fontFamily: "JetBrains Mono, ui-monospace, SFMono-Regular, Menlo, monospace"
    fontSize: 13px
    fontWeight: 500
    lineHeight: 16px
    letterSpacing: 0.5px
    textTransform: uppercase
  mono-caps-eyebrow:
    fontFamily: "JetBrains Mono, ui-monospace, SFMono-Regular, Menlo, monospace"
    fontSize: 11px
    fontWeight: 500
    lineHeight: 13px
    letterSpacing: 0.65px
    textTransform: uppercase
  mono-caption:
    fontFamily: "JetBrains Mono, ui-monospace, SFMono-Regular, Menlo, monospace"
    fontSize: 11px
    fontWeight: 400
    lineHeight: 15px
    letterSpacing: 0.3px

rounded:
  none: 0px
  xs: 3.25px
  sm: 4px
  md: 8px
  full: 9999px

spacing:
  xxs: 2px
  xs: 4px
  sm: 8px
  md: 12px
  lg: 16px
  xl: 20px
  2xl: 24px
  3xl: 32px
  4xl: 44px
  5xl: 48px
  section: 64px

motion:
  easing-standard: "cubic-bezier(0.22, 1, 0.36, 1)"
  easing-snappy: "cubic-bezier(0.2, 0, 0, 1)"
  duration-fast: "140ms"
  duration-base: "200ms"
  duration-slow: "320ms"
  spring-tab: "{ type: 'spring', stiffness: 420, damping: 32 }"
---

# InternVantage Design System (`design.md`)

## 1. Visual Architecture & Alternating Surface Rhythm

InternVantage adopts **Together AI's** high-contrast, research-grade aesthetic to make the platform feel like a **live AI intelligence engine** rather than a generic SaaS dashboard.

* **Dual-Surface Alternation:**
  * **Dark Midnight Navy (`#010120` `canvas-dark`):** Used for the sticky top navigation bar, the **AI Copilot / Grounded RAG Hero Band** on `/explorer`, the **Grounding Trace** code-style drawer, and the `/login` atmospheric split header.
  * **Pure White (`#ffffff` `canvas`):** Used for all structured reading, editing, and table surfaces—Role Benchmark cards, Week-1 Alignment Charter, Pre-Day-1 Skill Checklist, Senior Intake Form, and the Admin **Authentication Requests** table.
* **Single Signature Brand Chrome:** The three-stop Together AI gradient (`linear-gradient(90deg, #fc4c02 0%, #ef2cc1 50%, #bdbbff 100%)`) is reserved **strictly** for:
  1. A subtle atmospheric ribbon/glow in the `#010120` hero header.
  2. A `2px` animated top-edge shimmer bar while **Gemini AI** is generating/scrubbing.
  *(Never shrink the gradient to icon size or use it as a button background.)*
* **Pastel Stat Tiles:** Use `#c8f6f9` (`accent-mint`) and `#bdbbff` (`accent-periwinkle`) for high-visibility metric tiles (e.g., *Day-1 Readiness %*, *Verified Sample Size `n = X`*, *Pending Admin Requests*).
* **Flat Hairline Chrome:** Cards use `rounded-sm` (`4px`) with `1px solid #ebebeb` borders on white and `1px solid #26263a` on dark—**zero drop shadows** on standard cards.

---

## 2. Typography (`next/font/google`)

Load two Google Fonts in `src/app/layout.tsx`:
1. **`Inter`** (`weights: ["400", "500"]`, variable `--font-sans`): Carries all sentence-case headlines, body text, and card content. Never use bold `700`—rely on size and tight negative tracking (`-0.8px` to `-1.68px` on headings, `-0.16px` on body).
2. **`JetBrains Mono`** (`weights: ["400", "500"]`, variable `--font-mono`): Carries **all** section eyebrows, CTA button labels, table headers, `[S]`/`[P]` evidence tags, and `n = X` confidence badges in **UPPERCASE** with positive tracking (`0.05em`).

---

## 3. Motion, Transitions & Click Micro-Interactions

Install **`framer-motion`** (or use CSS transitions + Tailwind `transition-all`) to make every tab switch, button click, and AI response feel crisp, intentional, and responsive.

### A. Tab Switching (Sliding Spring Indicator + Cross-Fade)
Apply to the **3-Option Login Switcher** (`Register` / `User Sign In` / `Admin Sign In`), **Top Nav active route**, and **Admin Tabs** (`Authentication Requests` / `Record Moderation`):
* **Sliding Pill:** Use Framer Motion `layoutId="active-tab-pill"` with `{ type: "spring", stiffness: 420, damping: 32 }` inside a `#ebebeb` rail (`#181a30` on dark) so the active `#000000` (or `#ffffff`) indicator glides smoothly between tabs.
* **Tab Panel Content Transition:** Wrap tab panels in `<AnimatePresence mode="wait">` with:
  * `initial={{ opacity: 0, y: 6 }}`
  * `animate={{ opacity: 1, y: 0 }}`
  * `exit={{ opacity: 0, y: -4 }}`
  * `transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}`

### B. Tactile Click & Hover Effects
* **Primary & Secondary Buttons:**
  * Hover: `transition-all duration-150 ease-out hover:-translate-y-[1px] hover:opacity-90`
  * Click / Active Press: `active:scale-[0.97] active:translate-y-0` (gives immediate physical feedback on every click).
* **Benchmark & Action Cards:**
  * Hover: `transition-colors duration-150 hover:border-black/25` (on light) or `hover:border-white/25` (on dark).
* **Interactive Checkboxes (Pre-Day-1 Skills & 1:1 Pinning):**
  * Checked icon animates in with `scale: 0.7 → 1` (`160ms` spring).
  * Skill readiness progress bar fills smoothly with `transition-all duration-300 ease-out`.
* **Expandable Trays (Grounding Trace, AI 7-Day Prep Plan, PII Diff):**
  * Smooth accordion reveal (`height: 0 → "auto"`, `opacity: 0 → 1`, `220ms` ease-out).

### C. AI Generation Shimmer (Together AI Gradient)
* Whenever Gemini is running (`/api/qa`, `/api/charter/tailor`, `/api/skills/plan`, `/api/intake/parse`), display an animated `2px` gradient progress bar (`#fc4c02 → #ef2cc1 → #bdbbff`, `background-size: 200% 100%`) sliding across the top border of the active card, paired with a mono-caps status label (`SYNTHESIZING VERIFIED RECORDS...`).

### D. Accessibility
* Wrap motion preferences in `@media (prefers-reduced-motion: reduce)` so animations gracefully fall back to instant opacity fades for users who prefer reduced motion.

---

## 4. Screen-by-Screen Component Mapping

1. **Top Navigation (`nav-bar`):**
   * Sticky `64px` bar in `#010120` (`canvas-dark`) with `1px solid #26263a` bottom hairline.
   * Left: `InternVantage` wordmark (white, Inter `500`).
   * Center: Route links (`Explorer`, `Charter`, `Skills`, plus `Contribute` for `senior`/`admin`, and `Admin` for `admin` only) with sliding active underline.
   * Right: Live AI status pill (`LIVE GEMINI AI` in `#c8f6f9` mint text or `LOCAL DEMO`), Role badge, and `SIGN OUT` mono-caps button.

2. **3-Option Login & Registration Portal (`/login`):**
   * Split or centered `#010120` dark header band with the signature three-stop gradient accent line, transitioning into a crisp `#ffffff` auth card (`rounded-sm`, `1px solid #ebebeb`).
   * **3-Option Segmented Tab Rail (`#ebebeb`):** `REGISTER` | `USER SIGN IN` | `ADMIN SIGN IN` with sliding spring `#000000` active pill.
   * Clear mono-caps domain helper badges (`@stu.xim.edu.in` for Students, `@xim.edu.in` for Admin).

3. **Role Benchmark Explorer + Grounded RAG Copilot (`/explorer`):**
   * **Top Band (`#010120` dark):** Prominent **"Ask Verified Seniors"** AI Copilot input + Firm/Role filters + mint secondary CTA (`#c8f6f9`, black mono-caps text). Collapsible **Grounding Trace** rendered in `code-editor-mockup` style (`#010120` + `#26263a` border + `JetBrains Mono`).
   * **Main Band (`#ffffff` white):** 3-column structured benchmark cards (`Evaluation Criteria`, `Unwritten Rules`, `Stage Pitfalls`) + mint/periwinkle stat tiles for `n = X` confidence and `[P]`/`[S]` source tags.

4. **Week-1 Alignment Charter (`/charter`):**
   * White editorial workspace with an inline **"Tailor Charter with AI"** brief box, editable deliverable rows, pinnable 1:1 questions, and a black `#000000` `EXPORT PDF` button.
   * **Print Override (`@media print`):** Hides `.no-print` chrome (nav, AI drawer, buttons) and prints the `#ffffff` charter sheet cleanly with `#000000` text and `1px solid #d4d4d8` borders.

5. **Pre-Day-1 Skill Checklist (`/skills`):**
   * White checklist rows with `#ebebeb` dividers, `#c8f6f9` mint **Readiness %** stat tile, `#fef2f2` / `#dc2626` **Day-1 Priority Gaps** highlight, and a black `GENERATE 7-DAY PREP PLAN` AI trigger.

6. **Senior Outcome Intake (`/contribute`):**
   * White form topped by a `#010120` dark **"Quick AI Auto-Fill & PII Scrubber"** band where seniors paste a messy paragraph, click `EXTRACT & SCRUB PII`, and see highlighted `#fffbeb` / `#d97706` `[REDACTED]` diffs before publishing.

7. **Admin Screen — Authentication Requests (`/admin`):**
   * White full-width data table following Together AI's pricing table grammar: `#ebebeb` header row in `JetBrains Mono` uppercase (`NAME`, `EMAIL`, `ROLL NO`, `ROLE`, `STATUS`, `ACTIONS`), `1px solid #ebebeb` row dividers, `#059669` `APPROVE` and `#dc2626` `REJECT` buttons with tactile click scale.

---

## 5. Do's and Don'ts for Google Antigravity

### Do
* Use `#000000` (`button-primary`) with uppercase `JetBrains Mono` labels for primary CTAs on white surfaces, and `#c8f6f9` (`button-secondary-mint`) on `#010120` dark bands.
* Use `4px` (`rounded-sm`) consistently on buttons, cards, badges, and inputs.
* Add `framer-motion` sliding `layoutId` indicators on all tab bars and `active:scale-[0.97]` press feedback on all clickable buttons.

### Don't
* **Don't** set body paragraphs in `JetBrains Mono`—keep mono strictly for eyebrows, buttons, badges, and table headers.
* **Don't** add drop shadows to white cards—use `1px solid #ebebeb` hairlines and subtle hover border darkening.
* **Don't** use the orange-magenta-periwinkle gradient on small icons or regular buttons—reserve it strictly for hero chrome and the `2px` AI-thinking shimmer bar.