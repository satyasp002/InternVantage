"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  Check,
  Copy,
  Pin,
  Plus,
  Printer,
  Save,
  Sparkles,
  Trash2,
} from "lucide-react";
import type { CharterData, TrackOption } from "@/types";
import { AIShimmerBar } from "@/components/AIShimmerBar";

interface CharterClientProps {
  initialCompany: string;
  initialRole: string;
  tracks: TrackOption[];
}

export function CharterClient({
  initialCompany,
  initialRole,
  tracks,
}: CharterClientProps) {
  const [company, setCompany] = useState(initialCompany);
  const [role, setRole] = useState(initialRole);
  const [charter, setCharter] = useState<CharterData | null>(null);
  const [loading, setLoading] = useState(true);
  const [tailoring, setTailoring] = useState(false);
  const [saving, setSaving] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [aiModeNote, setAiModeNote] = useState<string | null>(null);

  const companies = useMemo(
    () => Array.from(new Set(tracks.map((t) => t.company))).sort(),
    [tracks]
  );

  const availableRoles = useMemo(
    () =>
      Array.from(
        new Set(tracks.filter((t) => t.company === company).map((t) => t.role))
      ).sort(),
    [tracks, company]
  );

  const handleCompanyChange = (nextCompany: string) => {
    const rolesForComp = tracks
      .filter((t) => t.company === nextCompany)
      .map((t) => t.role);
    setCompany(nextCompany);
    if (!rolesForComp.includes(role) && rolesForComp[0]) {
      setRole(rolesForComp[0]);
    }
  };

  const loadCharter = useCallback(async (comp: string, rl: string) => {
    setLoading(true);
    try {
      const res = await fetch(
        `/api/charter?company=${encodeURIComponent(comp)}&role=${encodeURIComponent(rl)}`
      );
      if (res.ok) {
        const json = (await res.json()) as { charter: CharterData };
        const storageKey = `iv_charter_v2_${comp}_${rl}`;
        const localSaved =
          typeof window !== "undefined" ? window.localStorage.getItem(storageKey) : null;
        if (localSaved) {
          try {
            const parsed = JSON.parse(localSaved) as CharterData;
            if (parsed.updated_at > json.charter.updated_at) {
              setCharter(parsed);
              return;
            }
          } catch {
            // ignore corrupt localStorage
          }
        }
        setCharter(json.charter);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadCharter(company, role);
  }, [company, role, loadCharter]);

  const persistCharter = async (next: CharterData) => {
    setSaving(true);
    try {
      if (typeof window !== "undefined") {
        window.localStorage.setItem(
          `iv_charter_v2_${next.company}_${next.role}`,
          JSON.stringify(next)
        );
      }
      const res = await fetch("/api/charter", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(next),
      });
      if (res.ok) {
        const json = await res.json();
        setCharter(json.charter);
        setStatusMsg("Charter saved.");
        setTimeout(() => setStatusMsg(null), 2500);
      }
    } finally {
      setSaving(false);
    }
  };

  const handleTailorWithAI = async () => {
    if (!charter) return;
    setTailoring(true);
    setAiModeNote(null);
    try {
      const res = await fetch("/api/charter/tailor", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          company: charter.company,
          role: charter.role,
          project_brief: charter.pre_brief_mode ? "" : charter.project_brief,
        }),
      });
      const json = await res.json();
      if (res.ok) {
        const updated: CharterData = {
          ...charter,
          deliverables: json.deliverables,
          questions: json.questions,
          success_metrics: json.success_metrics,
          rubric_weights: json.rubric_weights || charter.rubric_weights,
          updated_at: new Date().toISOString(),
        };
        setCharter(updated);
        setAiModeNote(
          json.ai_mode === "live_gemini"
            ? `Tailored with Live Gemini AI against ${json.grounding_count} verified records & rubric weights.`
            : `Tailored via Local Fallback using ${json.grounding_count} verified records.`
        );
        await persistCharter(updated);
      }
    } finally {
      setTailoring(false);
    }
  };

  const handleCopyMarkdown = async () => {
    if (!charter) return;
    const md = `# Week-1 Alignment Charter: ${charter.company} — ${charter.role}

## Core Deliverables
${charter.deliverables
  .map((d) => `- [${d.completed ? "x" : " "}] **(${d.milestone})** ${d.title} — *Metric: ${d.metric}*`)
  .join("\n")}

## Leadership PPO Success Metrics
${charter.success_metrics.map((m) => `- ${m}`).join("\n")}

## Manager 1:1 Alignment Questions
${charter.questions
  .filter((q) => q.pinned)
  .map((q, i) => `${i + 1}. ${q.question}\n   - *Why it matters:* ${q.why_it_matters}`)
  .join("\n")}
`;
    await navigator.clipboard.writeText(md);
    setStatusMsg("Copied Charter Markdown to clipboard.");
    setTimeout(() => setStatusMsg(null), 2500);
  };

  const rubricEntries = Object.entries(charter?.rubric_weights || {});

  return (
    <div className="flex-1 flex flex-col">
      {/* Dark AI Brief Tailor Band */}
      <section className="no-print bg-canvas-dark text-on-dark border-b border-hairline-dark">
        <div className="h-[3px] w-full together-gradient-bar" />
        <AIShimmerBar
          active={tailoring}
          label="TAILORING WEEK-1 CHARTER & RUBRIC ALIGNMENT WITH GEMINI..."
          dark
        />

        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 mb-6">
            <div>
              <span className="mono-eyebrow text-accent-mint">
                WEEK-1 ALIGNMENT CHARTER · RUBRIC-WEIGHTED 1:1 KIT
              </span>
              <h1 className="mt-2 text-[28px] sm:text-[36px] font-medium tracking-[-0.02em] text-white">
                {company} · {role}
              </h1>
              <p className="mt-1.5 text-[14px] text-on-dark-muted max-w-2xl">
                Pre-populated from verified Week-1 deliverables, evaluation rubric weights, and 5 manager alignment questions.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <select
                value={company}
                onChange={(e) => handleCompanyChange(e.target.value)}
                className="px-3 py-2 rounded-sm border border-hairline-dark bg-surface-dark-soft text-white text-[13px]"
              >
                {companies.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
              <select
                value={role}
                onChange={(e) => setRole(e.target.value)}
                className="px-3 py-2 rounded-sm border border-hairline-dark bg-surface-dark-soft text-white text-[13px]"
              >
                {availableRoles.map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {charter && (
            <div className="p-5 rounded-sm border border-hairline-dark bg-surface-dark-soft">
              <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
                <span className="mono-eyebrow text-accent-mint">
                  PASTE YOUR INTERNSHIP PROJECT BRIEF / JD
                </span>
                <label className="inline-flex items-center gap-2 cursor-pointer font-mono text-[11px] uppercase text-on-dark-muted">
                  <input
                    type="checkbox"
                    checked={charter.pre_brief_mode}
                    onChange={(e) =>
                      setCharter({ ...charter, pre_brief_mode: e.target.checked })
                    }
                    className="accent-accent-mint"
                  />
                  Pre-Brief Discovery Mode (haven&apos;t received brief yet)
                </label>
              </div>

              <textarea
                rows={3}
                disabled={charter.pre_brief_mode}
                value={charter.project_brief}
                onChange={(e) =>
                  setCharter({ ...charter, project_brief: e.target.value })
                }
                placeholder={
                  charter.pre_brief_mode
                    ? "Pre-Brief Discovery Mode enabled — uncheck above once your manager shares your project brief."
                    : "Example: My project is to improve self-serve SaaS trial activation and define telemetry KPIs for our Q3 product pod..."
                }
                className="w-full px-3.5 py-2.5 rounded-sm border border-hairline-dark bg-canvas-dark text-white placeholder:text-on-dark-muted/60 text-[14px] focus:outline-none focus:border-accent-mint disabled:opacity-50"
              />

              <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
                <span className="text-[12px] text-on-dark-muted">
                  {aiModeNote ||
                    "Gemini tailors deliverables & 1:1 questions against real firm rubric weights."}
                </span>
                <motion.button
                  whileTap={{ scale: 0.97 }}
                  type="button"
                  disabled={tailoring}
                  onClick={handleTailorWithAI}
                  className="px-4 py-2.5 rounded-sm bg-accent-mint text-ink mono-btn inline-flex items-center gap-2 hover:-translate-y-[1px] hover:opacity-90 disabled:opacity-50 transition-all cursor-pointer"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  {tailoring ? "TAILORING..." : "TAILOR CHARTER WITH AI"}
                </motion.button>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Main White Editable Charter Sheet */}
      <main className="flex-1 bg-canvas py-8 px-4 sm:px-6">
        <div className="max-w-6xl mx-auto">
          <div className="no-print mb-5 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <span className="mono-eyebrow text-body">1-PAGE PRINTABLE CHARTER</span>
              <AnimatePresence>
                {statusMsg && (
                  <motion.span
                    initial={{ opacity: 0, x: -4 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0 }}
                    className="px-2.5 py-0.5 rounded-sm bg-semantic-success-bg text-semantic-success font-mono text-[11px] uppercase"
                  >
                    {statusMsg}
                  </motion.span>
                )}
              </AnimatePresence>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <motion.button
                whileTap={{ scale: 0.97 }}
                type="button"
                disabled={!charter || saving}
                onClick={() => charter && persistCharter(charter)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-sm border border-hairline hover:border-ink mono-btn text-ink cursor-pointer"
              >
                <Save className="w-3.5 h-3.5" />
                {saving ? "SAVING..." : "SAVE CHARTER"}
              </motion.button>
              <motion.button
                whileTap={{ scale: 0.97 }}
                type="button"
                disabled={!charter}
                onClick={handleCopyMarkdown}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-sm border border-hairline hover:border-ink mono-btn text-ink cursor-pointer"
              >
                <Copy className="w-3.5 h-3.5" />
                COPY MARKDOWN
              </motion.button>
              <motion.button
                whileTap={{ scale: 0.97 }}
                type="button"
                disabled={!charter}
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-sm bg-primary text-on-primary mono-btn hover:opacity-90 cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" />
                EXPORT / PRINT PDF
              </motion.button>
            </div>
          </div>

          {loading || !charter ? (
            <div className="py-16 text-center font-mono text-[12px] uppercase text-body">
              LOADING CHARTER WORKSPACE...
            </div>
          ) : (
            <div className="print-sheet rounded-sm border border-hairline bg-canvas p-6 sm:p-8 space-y-8">
              <div className="border-b border-hairline pb-4 flex flex-wrap items-baseline justify-between gap-2">
                <div>
                  <div className="mono-eyebrow text-body-muted">
                    INTERNVANTAGE · WEEK-1 MANAGER ALIGNMENT CHARTER
                  </div>
                  <h2 className="mt-1 text-[24px] font-medium tracking-[-0.02em] text-ink">
                    {charter.company} — {charter.role}
                  </h2>
                </div>
                <span className="font-mono text-[11px] uppercase text-body">
                  GROUNDED IN VERIFIED SENIOR PPO CRITERIA
                </span>
              </div>

              {rubricEntries.length > 0 && (
                <section className="print-break-avoid p-4 rounded-sm border border-hairline bg-zinc-50/60">
                  <div className="mono-eyebrow text-ink mb-2">
                    TARGET EVALUATION RUBRIC WEIGHTS
                  </div>
                  <div className="flex flex-wrap gap-3">
                    {rubricEntries.map(([label, pct]) => (
                      <span
                        key={label}
                        className="px-2.5 py-1 rounded-sm border border-hairline bg-white font-mono text-[11px] text-ink"
                      >
                        {label}: <strong>{pct}%</strong>
                      </span>
                    ))}
                  </div>
                </section>
              )}

              {/* Section 1: Deliverables */}
              <section className="print-break-avoid">
                <div className="flex items-center justify-between mb-3">
                  <span className="mono-eyebrow text-ink">
                    1. DELIVERABLES &amp; MILESTONE CHECKLIST
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setCharter({
                        ...charter,
                        deliverables: [
                          ...charter.deliverables,
                          {
                            id: `del-custom-${Date.now()}`,
                            title: "New custom milestone deliverable",
                            metric: "Quantified KPI / manager sign-off",
                            milestone: "Week 1",
                            completed: false,
                          },
                        ],
                      })
                    }
                    className="no-print inline-flex items-center gap-1 px-2.5 py-1 rounded-sm border border-hairline hover:border-ink font-mono text-[11px] uppercase cursor-pointer"
                  >
                    <Plus className="w-3 h-3" /> Add Deliverable
                  </button>
                </div>

                <div className="divide-y divide-hairline border border-hairline rounded-sm">
                  {charter.deliverables.map((del, idx) => (
                    <div
                      key={del.id}
                      className="p-4 flex flex-col sm:flex-row sm:items-start gap-3"
                    >
                      <button
                        type="button"
                        onClick={() => {
                          const next = [...charter.deliverables];
                          next[idx] = { ...del, completed: !del.completed };
                          setCharter({ ...charter, deliverables: next });
                        }}
                        className={`mt-0.5 w-5 h-5 rounded-sm border flex items-center justify-center shrink-0 cursor-pointer transition-colors ${
                          del.completed
                            ? "bg-primary border-primary text-white"
                            : "border-ink/30 bg-white"
                        }`}
                      >
                        {del.completed && <Check className="w-3.5 h-3.5" />}
                      </button>

                      <div className="flex-1 space-y-1.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <select
                            value={del.milestone}
                            onChange={(e) => {
                              const next = [...charter.deliverables];
                              next[idx] = {
                                ...del,
                                milestone: e.target.value as "Week 1" | "Mid-Review" | "Final Review",
                              };
                              setCharter({ ...charter, deliverables: next });
                            }}
                            className="px-2 py-0.5 rounded-sm bg-hairline font-mono text-[10px] uppercase text-ink"
                          >
                            <option value="Week 1">Week 1</option>
                            <option value="Mid-Review">Mid-Review</option>
                            <option value="Final Review">Final Review</option>
                          </select>
                          <input
                            type="text"
                            value={del.title}
                            onChange={(e) => {
                              const next = [...charter.deliverables];
                              next[idx] = { ...del, title: e.target.value };
                              setCharter({ ...charter, deliverables: next });
                            }}
                            className={`flex-1 min-w-[220px] text-[14px] font-medium bg-transparent focus:outline-none border-b border-transparent focus:border-hairline ${
                              del.completed ? "line-through text-body-muted" : "text-ink"
                            }`}
                          />
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="mono-eyebrow text-body-muted">SUCCESS BAR:</span>
                          <input
                            type="text"
                            value={del.metric}
                            onChange={(e) => {
                              const next = [...charter.deliverables];
                              next[idx] = { ...del, metric: e.target.value };
                              setCharter({ ...charter, deliverables: next });
                            }}
                            className="flex-1 text-[13px] text-body bg-transparent focus:outline-none border-b border-transparent focus:border-hairline"
                          />
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() =>
                          setCharter({
                            ...charter,
                            deliverables: charter.deliverables.filter((d) => d.id !== del.id),
                          })
                        }
                        className="no-print text-body-muted hover:text-semantic-error p-1 cursor-pointer"
                        title="Remove deliverable"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
              </section>

              {/* Section 2: Leadership PPO Success Metrics */}
              <section className="print-break-avoid">
                <div className="mono-eyebrow text-ink mb-3">
                  2. LEADERSHIP PPO EVALUATION CRITERIA
                </div>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  {charter.success_metrics.map((m, idx) => (
                    <div
                      key={idx}
                      className="p-3.5 rounded-sm border border-hairline bg-zinc-50/50"
                    >
                      <div className="mono-eyebrow text-body-muted mb-1">
                        CRITERION 0{idx + 1}
                      </div>
                      <textarea
                        rows={2}
                        value={m}
                        onChange={(e) => {
                          const next = [...charter.success_metrics];
                          next[idx] = e.target.value;
                          setCharter({ ...charter, success_metrics: next });
                        }}
                        className="w-full text-[13px] text-ink bg-transparent focus:outline-none resize-none leading-[1.4]"
                      />
                    </div>
                  ))}
                </div>
              </section>

              {/* Section 3: 5 Week-1 Manager 1:1 Questions */}
              <section className="print-break-avoid">
                <div className="mono-eyebrow text-ink mb-3">
                  3. WEEK-1 MANAGER 1:1 ALIGNMENT QUESTIONS (5)
                </div>
                <div className="space-y-3">
                  {charter.questions.map((q, idx) => (
                    <div
                      key={q.id}
                      className={`p-4 rounded-sm border transition-colors ${
                        q.pinned
                          ? "border-ink/30 bg-canvas"
                          : "border-hairline bg-zinc-50/40 opacity-75"
                      }`}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-1">
                            <span className="mono-eyebrow text-ink">Q0{idx + 1}</span>
                            <span className="font-mono text-[11px] text-body">
                              · {q.why_it_matters}
                            </span>
                          </div>
                          <input
                            type="text"
                            value={q.question}
                            onChange={(e) => {
                              const next = [...charter.questions];
                              next[idx] = { ...q, question: e.target.value };
                              setCharter({ ...charter, questions: next });
                            }}
                            className="w-full text-[15px] font-medium text-ink bg-transparent focus:outline-none border-b border-transparent focus:border-hairline"
                          />
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            const next = [...charter.questions];
                            next[idx] = { ...q, pinned: !q.pinned };
                            setCharter({ ...charter, questions: next });
                          }}
                          className={`no-print p-1.5 rounded-sm border cursor-pointer ${
                            q.pinned
                              ? "border-ink bg-primary text-white"
                              : "border-hairline text-body"
                          }`}
                          title={q.pinned ? "Pinned to 1:1 Sheet" : "Pin Question"}
                        >
                          <Pin className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
