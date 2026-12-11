"use client";

import { useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Lock,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import type { DomainCluster, PPOOutcome, RedactedDiffItem } from "@/types";
import { AIShimmerBar } from "@/components/AIShimmerBar";

interface ContributeClientProps {
  companies: string[];
  roles: string[];
  domains: DomainCluster[];
}

const SAMPLE_REFLECTION =
  "I interned as a Product Management Intern - Software at IBM last summer (roll UM24019) and converted my PPO. My manager Rahul Sharma cared far more about writing crisp SQL funnel queries, Jira epics, and PRDs with explicit engineering non-goals than flashy decks. In Week 1-2 I wasted 4 days reading Confluence wikis instead of shadowing customer discovery calls with Priya Nair. For Mid-Review, lock your activation metric baseline and align with the tech lead 48 hours beforehand.";

export function ContributeClient({
  companies,
  roles,
  domains,
}: ContributeClientProps) {
  const [rawText, setRawText] = useState("");
  const [extracting, setExtracting] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [redactedDiffs, setRedactedDiffs] = useState<RedactedDiffItem[]>([]);
  const [parseAiMode, setParseAiMode] = useState<string | null>(null);

  // Structured Form State
  const [company, setCompany] = useState("");
  const [role, setRole] = useState("");
  const [domainCluster, setDomainCluster] = useState<DomainCluster>(
    domains[0] || "Systems"
  );
  const [programTrack, setProgramTrack] = useState("");
  const [durationWeeks, setDurationWeeks] = useState<number>(8);
  const [ppoOutcome, setPpoOutcome] = useState<PPOOutcome>("Converted");
  const [projectContext, setProjectContext] = useState("");
  const [ppoCriteriaText, setPpoCriteriaText] = useState("");
  const [unwrittenRulesText, setUnwrittenRulesText] = useState("");
  const [pitfallWeek12, setPitfallWeek12] = useState("");
  const [pitfallMid, setPitfallMid] = useState("");
  const [pitfallFinal, setPitfallFinal] = useState("");
  const [skillsText, setSkillsText] = useState("");
  const [toolsText, setToolsText] = useState("");
  const [deliverablesText, setDeliverablesText] = useState("");
  const [questionsText, setQuestionsText] = useState("");

  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [publishedRecord, setPublishedRecord] = useState<{
    id: string;
    company: string;
    role: string;
  } | null>(null);

  const handleExtractAndScrub = async () => {
    if (rawText.trim().length < 15) {
      setErrorMsg("Please paste at least 2–3 sentences about your internship first.");
      return;
    }
    setErrorMsg(null);
    setExtracting(true);
    try {
      const res = await fetch("/api/intake/parse", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ raw_text: rawText }),
      });
      const json = await res.json();
      if (!res.ok) {
        setErrorMsg(json.message || "AI extraction failed.");
        return;
      }

      const f = json.parsed_fields;
      setCompany(f.company || "");
      setRole(f.role || "");
      setDomainCluster(f.domain_cluster || domains[0] || "Systems");
      setProgramTrack(f.program_track || "");
      setDurationWeeks(f.typical_duration_weeks || 8);
      setPpoOutcome(f.ppo_outcome || "Converted");
      setProjectContext(f.project_context || "");
      setPpoCriteriaText((f.ppo_criteria || []).join("\n"));
      setUnwrittenRulesText((f.unwritten_rules || []).join("\n"));
      setPitfallWeek12(f.stage_pitfalls?.week_1_2 || "");
      setPitfallMid(f.stage_pitfalls?.mid_review || "");
      setPitfallFinal(f.stage_pitfalls?.final_review || "");
      setSkillsText((f.required_skills || []).join(", "));
      setToolsText((f.day1_tools_and_frameworks || []).join(", "));
      setDeliverablesText((f.week1_deliverables || []).join("\n"));
      setQuestionsText((f.manager_1on1_questions || []).join("\n"));
      setRedactedDiffs(json.redacted_items || []);
      setParseAiMode(
        json.ai_mode === "live_gemini" ? "LIVE GEMINI AI + REGEX" : "LOCAL SCRUBBER"
      );
    } finally {
      setExtracting(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setPublishedRecord(null);

    const criteriaLines = ppoCriteriaText
      .split(/\n+/)
      .map((s) => s.trim())
      .filter(Boolean);

    if (criteriaLines.length === 0) {
      setErrorMsg(
        "Guardrail Refusal: PPO Evaluation Criteria cannot be blank. Please provide at least one concrete evaluation criterion."
      );
      return;
    }

    const splitLines = (txt: string) =>
      txt
        .split(/\n+/)
        .map((s) => s.trim())
        .filter(Boolean);

    const splitComma = (txt: string) =>
      txt
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);

    setSubmitting(true);
    try {
      const res = await fetch("/api/outcomes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          company,
          role,
          domain_cluster: domainCluster,
          program_track: programTrack,
          typical_duration_weeks: Number(durationWeeks) || 8,
          ppo_outcome: ppoOutcome,
          project_context: projectContext,
          ppo_criteria: criteriaLines,
          unwritten_rules: splitLines(unwrittenRulesText),
          stage_pitfalls: {
            week_1_2: pitfallWeek12,
            mid_review: pitfallMid,
            final_review: pitfallFinal,
          },
          required_skills: splitComma(skillsText),
          day1_tools_and_frameworks: splitComma(toolsText),
          week1_deliverables: splitLines(deliverablesText),
          manager_1on1_questions: splitLines(questionsText),
        }),
      });

      const json = await res.json();
      if (!res.ok) {
        setErrorMsg(json.message || "Submission rejected.");
        return;
      }

      setPublishedRecord({
        id: json.outcome.id,
        company: json.outcome.company,
        role: json.outcome.role,
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex-1 flex flex-col">
      {/* Dark AI Quick-Dump Extractor & PII Scrubber Band */}
      <section className="bg-canvas-dark text-on-dark border-b border-hairline-dark">
        <div className="h-[3px] w-full together-gradient-bar" />
        <AIShimmerBar
          active={extracting}
          label="EXTRACTING STRUCTURED BENCHMARKS & SCRUBBING PII..."
          dark
        />

        <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
            <div>
              <span className="mono-eyebrow text-accent-mint">
                SENIOR OUTCOME INTAKE · &lt; 3 MIN ANONYMOUS CAPTURE
              </span>
              <h1 className="mt-2 text-[28px] sm:text-[36px] font-medium tracking-[-0.02em] text-white">
                AI Quick-Dump &amp; Live PII Scrubber
              </h1>
              <p className="mt-1.5 text-[14px] text-on-dark-muted max-w-2xl">
                Paste 3–5 messy sentences below. Gemini extracts all structured fields across the 5 canonical domains and automatically redacts names, roll numbers, and emails before saving.
              </p>
            </div>

            <button
              type="button"
              onClick={() => setRawText(SAMPLE_REFLECTION)}
              className="px-3 py-1.5 rounded-sm border border-hairline-dark bg-surface-dark-soft hover:border-accent-mint font-mono text-[11px] uppercase text-accent-mint cursor-pointer"
            >
              Load Sample w/ Manager Name &amp; Roll No
            </button>
          </div>

          <textarea
            rows={4}
            value={rawText}
            onChange={(e) => setRawText(e.target.value)}
            placeholder="Example: I interned at IBM as a Product Management Intern - Software (UM24019). My manager Rahul Sharma graded heavily on SQL funnel diagnostics and engineering-ready PRDs..."
            className="w-full px-4 py-3 rounded-sm border border-hairline-dark bg-surface-dark-soft text-white placeholder:text-on-dark-muted/60 text-[14px] focus:outline-none focus:border-accent-mint"
          />

          <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
            <div className="inline-flex items-center gap-2 font-mono text-[11px] text-on-dark-muted uppercase">
              <Lock className="w-3.5 h-3.5 text-accent-mint" />
              ZERO IDENTITY STORAGE: YOUR NAME &amp; ROLL NO ARE NEVER ATTACHED
            </div>

            <motion.button
              whileTap={{ scale: 0.97 }}
              type="button"
              disabled={extracting}
              onClick={handleExtractAndScrub}
              className="px-5 py-2.5 rounded-sm bg-accent-mint text-ink mono-btn inline-flex items-center gap-2 hover:-translate-y-[1px] hover:opacity-90 disabled:opacity-50 transition-all cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5" />
              {extracting ? "SCRUBBING..." : "EXTRACT & SCRUB PII"}
            </motion.button>
          </div>

          {/* Live Side-by-Side PII Redaction Diff */}
          <AnimatePresence>
            {redactedDiffs.length > 0 && (
              <motion.div
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: "auto", opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                className="overflow-hidden mt-5"
              >
                <div className="p-4 rounded-sm border border-semantic-warning/50 bg-semantic-warning-bg text-ink">
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
                    <span className="mono-eyebrow text-semantic-warning">
                      LIVE PII REDACTION DIFF ({redactedDiffs.length} ITEMS SCRUBBED)
                    </span>
                    {parseAiMode && (
                      <span className="px-2 py-0.5 rounded-sm bg-white border border-semantic-warning/30 font-mono text-[10px] uppercase">
                        {parseAiMode}
                      </span>
                    )}
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {redactedDiffs.map((diff, i) => (
                      <div
                        key={i}
                        className="p-2.5 rounded-sm bg-white border border-semantic-warning/30 flex items-center justify-between gap-2 font-mono text-[12px]"
                      >
                        <span className="line-through text-semantic-error truncate">
                          &ldquo;{diff.original}&rdquo;
                        </span>
                        <ArrowRight className="w-3.5 h-3.5 shrink-0 text-body" />
                        <span className="px-1.5 py-0.5 rounded-sm bg-semantic-warning-bg text-semantic-warning font-medium shrink-0">
                          {diff.replacement}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </section>

      {/* Main White Structured Outcome Form */}
      <main className="flex-1 bg-canvas py-8 px-4 sm:px-6">
        <div className="max-w-5xl mx-auto">
          {errorMsg && (
            <div className="mb-6 p-4 rounded-sm border border-semantic-error/40 bg-semantic-error-bg flex items-start gap-3">
              <AlertTriangle className="w-4 h-4 text-semantic-error shrink-0 mt-0.5" />
              <div className="text-[14px] text-ink font-medium">{errorMsg}</div>
            </div>
          )}

          {publishedRecord && (
            <div className="mb-6 p-5 rounded-sm border border-semantic-success/40 bg-semantic-success-bg flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-start gap-3">
                <CheckCircle2 className="w-5 h-5 text-semantic-success shrink-0 mt-0.5" />
                <div>
                  <div className="mono-eyebrow text-semantic-success">
                    PUBLISHED ANONYMOUSLY AS [P] VERIFIED PRIMARY SENIOR RECORD
                  </div>
                  <p className="mt-1 text-[14px] text-ink">
                    {publishedRecord.company} ({publishedRecord.role}) is now live in Explorer, Charter, Skills, and Grounded RAG Q&amp;A.
                  </p>
                </div>
              </div>
              <Link
                href={`/explorer?company=${encodeURIComponent(publishedRecord.company)}&role=${encodeURIComponent(publishedRecord.role)}`}
                className="px-4 py-2 rounded-sm bg-primary text-on-primary mono-btn shrink-0"
              >
                VIEW IN EXPLORER
              </Link>
            </div>
          )}

          <form
            onSubmit={handleSubmit}
            className="rounded-sm border border-hairline p-6 sm:p-8 space-y-6 bg-canvas"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-hairline">
              <span className="mono-eyebrow text-ink">
                STRUCTURED BENCHMARK RECORD
              </span>
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-sm bg-accent-mint text-ink font-mono text-[11px] uppercase">
                <ShieldCheck className="w-3.5 h-3.5" />
                WILL PUBLISH AS [P] ANONYMOUS
              </span>
            </div>

            {/* Autocomplete Datalists for existing Companies & Roles */}
            <datalist id="existing-companies-list">
              {companies.map((c) => (
                <option key={c} value={c} />
              ))}
            </datalist>
            <datalist id="existing-roles-list">
              {roles.map((r) => (
                <option key={r} value={r} />
              ))}
            </datalist>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div>
                <label className="block mono-eyebrow text-body mb-1.5">
                  Company * (Autocomplete or New)
                </label>
                <input
                  type="text"
                  required
                  list="existing-companies-list"
                  value={company}
                  onChange={(e) => setCompany(e.target.value)}
                  placeholder="IBM"
                  className="w-full px-3 py-2 rounded-sm border border-hairline text-[14px] focus:outline-none focus:border-ink"
                />
              </div>

              <div>
                <label className="block mono-eyebrow text-body mb-1.5">
                  Role Title * (Autocomplete or New)
                </label>
                <input
                  type="text"
                  required
                  list="existing-roles-list"
                  value={role}
                  onChange={(e) => setRole(e.target.value)}
                  placeholder="Product Management Intern - Software"
                  className="w-full px-3 py-2 rounded-sm border border-hairline text-[14px] focus:outline-none focus:border-ink"
                />
              </div>

              <div>
                <label className="block mono-eyebrow text-body mb-1.5">
                  Domain Cluster *
                </label>
                <select
                  value={domainCluster}
                  onChange={(e) => setDomainCluster(e.target.value as DomainCluster)}
                  className="w-full px-3 py-2 rounded-sm border border-hairline text-[14px] bg-canvas focus:outline-none focus:border-ink"
                >
                  {domains.map((d) => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block mono-eyebrow text-body mb-1.5">
                  PPO Outcome *
                </label>
                <select
                  value={ppoOutcome}
                  onChange={(e) => setPpoOutcome(e.target.value as PPOOutcome)}
                  className="w-full px-3 py-2 rounded-sm border border-hairline text-[14px] bg-canvas focus:outline-none focus:border-ink"
                >
                  <option value="Converted">Converted</option>
                  <option value="PPI / Waitlisted">PPI / Waitlisted</option>
                  <option value="Not Converted">Not Converted</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
              <div className="sm:col-span-3">
                <label className="block mono-eyebrow text-body mb-1.5">
                  Program Track
                </label>
                <input
                  type="text"
                  value={programTrack}
                  onChange={(e) => setProgramTrack(e.target.value)}
                  placeholder="Enterprise Software & Hybrid Cloud PM Pod"
                  className="w-full px-3 py-2 rounded-sm border border-hairline text-[14px] focus:outline-none focus:border-ink"
                />
              </div>
              <div>
                <label className="block mono-eyebrow text-body mb-1.5">
                  Duration (Weeks)
                </label>
                <input
                  type="number"
                  min={4}
                  max={24}
                  value={durationWeeks}
                  onChange={(e) => setDurationWeeks(Number(e.target.value) || 8)}
                  className="w-full px-3 py-2 rounded-sm border border-hairline text-[14px] focus:outline-none focus:border-ink"
                />
              </div>
            </div>

            <div>
              <label className="block mono-eyebrow text-body mb-1.5">
                Project Context Summary
              </label>
              <textarea
                rows={2}
                value={projectContext}
                onChange={(e) => setProjectContext(e.target.value)}
                placeholder="Brief anonymized summary of the project mandate and team scope..."
                className="w-full px-3 py-2 rounded-sm border border-hairline text-[14px] focus:outline-none focus:border-ink"
              />
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
              <div>
                <label className="block mono-eyebrow text-ink mb-1.5">
                  PPO Evaluation Criteria * (Required — one per line)
                </label>
                <textarea
                  rows={4}
                  value={ppoCriteriaText}
                  onChange={(e) => setPpoCriteriaText(e.target.value)}
                  placeholder="Ship quantified SQL funnel baseline by Week 3&#10;Deliver engineering-ready PRD with explicit non-goals"
                  className="w-full px-3 py-2.5 rounded-sm border border-hairline text-[14px] focus:outline-none focus:border-ink"
                />
              </div>

              <div>
                <label className="block mono-eyebrow text-body mb-1.5">
                  Unwritten Rules &amp; Leadership Norms (one per line)
                </label>
                <textarea
                  rows={4}
                  value={unwrittenRulesText}
                  onChange={(e) => setUnwrittenRulesText(e.target.value)}
                  placeholder="Pre-align with tech lead 48h before Mid-Review&#10;Send 4-bullet Friday async progress recaps"
                  className="w-full px-3 py-2.5 rounded-sm border border-hairline text-[14px] focus:outline-none focus:border-ink"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block mono-eyebrow text-semantic-error mb-1.5">
                  Week 1–2 Pitfall
                </label>
                <textarea
                  rows={2}
                  value={pitfallWeek12}
                  onChange={(e) => setPitfallWeek12(e.target.value)}
                  placeholder="Waiting passively for PRD templates..."
                  className="w-full px-3 py-2 rounded-sm border border-hairline text-[13px] focus:outline-none focus:border-ink"
                />
              </div>
              <div>
                <label className="block mono-eyebrow text-semantic-warning mb-1.5">
                  Mid-Review Pitfall
                </label>
                <textarea
                  rows={2}
                  value={pitfallMid}
                  onChange={(e) => setPitfallMid(e.target.value)}
                  placeholder="Presenting market slides with zero telemetry..."
                  className="w-full px-3 py-2 rounded-sm border border-hairline text-[13px] focus:outline-none focus:border-ink"
                />
              </div>
              <div>
                <label className="block mono-eyebrow text-body mb-1.5">
                  Final Review Pitfall
                </label>
                <textarea
                  rows={2}
                  value={pitfallFinal}
                  onChange={(e) => setPitfallFinal(e.target.value)}
                  placeholder="Omitting quantified adoption or ARR impact..."
                  className="w-full px-3 py-2 rounded-sm border border-hairline text-[13px] focus:outline-none focus:border-ink"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block mono-eyebrow text-body mb-1.5">
                  Required Day-1 Skills (comma-separated)
                </label>
                <input
                  type="text"
                  value={skillsText}
                  onChange={(e) => setSkillsText(e.target.value)}
                  placeholder="SQL Funnel Queries, PRD Authoring, RICE Modeling"
                  className="w-full px-3 py-2 rounded-sm border border-hairline text-[14px] focus:outline-none focus:border-ink"
                />
              </div>

              <div>
                <label className="block mono-eyebrow text-body mb-1.5">
                  Day-1 Tools &amp; Frameworks (comma-separated)
                </label>
                <input
                  type="text"
                  value={toolsText}
                  onChange={(e) => setToolsText(e.target.value)}
                  placeholder="Jira & Confluence, Figma, RICE / MoSCoW"
                  className="w-full px-3 py-2 rounded-sm border border-hairline text-[14px] focus:outline-none focus:border-ink"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
              <div>
                <label className="block mono-eyebrow text-body mb-1.5">
                  Week-1 Deliverables (one per line)
                </label>
                <textarea
                  rows={3}
                  value={deliverablesText}
                  onChange={(e) => setDeliverablesText(e.target.value)}
                  placeholder="Publish 1-page Problem Brief with baseline metric"
                  className="w-full px-3 py-2 rounded-sm border border-hairline text-[13px] focus:outline-none focus:border-ink"
                />
              </div>

              <div>
                <label className="block mono-eyebrow text-body mb-1.5">
                  Recommended Manager 1:1 Questions (one per line)
                </label>
                <textarea
                  rows={3}
                  value={questionsText}
                  onChange={(e) => setQuestionsText(e.target.value)}
                  placeholder="Which 2 activation bottlenecks carry the highest Mid-Review visibility?"
                  className="w-full px-3 py-2 rounded-sm border border-hairline text-[13px] focus:outline-none focus:border-ink"
                />
              </div>
            </div>

            <div className="pt-4 border-t border-hairline flex flex-wrap items-center justify-between gap-4">
              <span className="text-[13px] text-body">
                Server-side PII scrubbing runs again on submit. Blank criteria are rejected automatically.
              </span>
              <motion.button
                whileTap={{ scale: 0.97 }}
                type="submit"
                disabled={submitting}
                className="px-6 py-3 rounded-sm bg-primary text-on-primary mono-btn hover:opacity-90 disabled:opacity-50 cursor-pointer"
              >
                {submitting ? "PUBLISHING ANONYMOUSLY..." : "PUBLISH VERIFIED OUTCOME [P]"}
              </motion.button>
            </div>
          </form>
        </div>
      </main>
    </div>
  );
}
