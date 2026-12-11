"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import {
  AlertOctagon,
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  Code2,
  ExternalLink,
  FileText,
  Layers,
  ListChecks,
  ShieldAlert,
  Sparkles,
  Wrench,
} from "lucide-react";
import type {
  BenchmarkResponse,
  QAResponse,
  SeniorOutcome,
} from "@/types";
import { AIShimmerBar } from "@/components/AIShimmerBar";

interface ExplorerClientProps {
  initialData: BenchmarkResponse;
  initialCompany: string;
  initialRole: string;
  initialDomain: string;
}

type PitfallStage = "week_1_2" | "mid_review" | "final_review";

function OutcomeCard({
  rec,
  isFirmMatch,
  coldStartFallback,
  isHighlighted,
}: {
  rec: SeniorOutcome;
  isFirmMatch: boolean;
  coldStartFallback: boolean;
  isHighlighted: boolean;
}) {
  const [pitfallTab, setPitfallTab] = useState<PitfallStage>("week_1_2");

  const weightEntries = Object.entries(rec.evaluation_rubric_weights || {});

  const pitfallTabs: { id: PitfallStage; label: string }[] = [
    { id: "week_1_2", label: "Week 1–2" },
    { id: "mid_review", label: "Mid-Review" },
    { id: "final_review", label: "Final Review" },
  ];

  const outcomeClass =
    rec.ppo_outcome === "Converted"
      ? "bg-semantic-success-bg text-semantic-success border-semantic-success/30"
      : rec.ppo_outcome === "PPI / Waitlisted"
      ? "bg-semantic-warning-bg text-semantic-warning border-semantic-warning/30"
      : "bg-semantic-error-bg text-semantic-error border-semantic-error/30";

  return (
    <motion.article
      id={`outcome-card-${rec.id}`}
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2 }}
      className={`rounded-sm border transition-colors duration-150 bg-canvas ${
        isHighlighted
          ? "border-accent-orange ring-1 ring-accent-orange"
          : "border-hairline hover:border-ink/25"
      }`}
    >
      {/* Card Header */}
      <div className="px-5 py-4 border-b border-hairline flex flex-wrap items-start justify-between gap-3 bg-zinc-50/50">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`px-2 py-0.5 rounded-sm font-mono text-[11px] font-medium uppercase ${
                rec.source_tag === "P"
                  ? "bg-accent-mint text-ink"
                  : "bg-accent-periwinkle text-ink"
              }`}
            >
              [{rec.source_tag}] {rec.source_tag === "P" ? "PRIMARY SENIOR" : "BENCHMARK"}
            </span>
            <span className="px-2 py-0.5 rounded-sm border border-hairline bg-white font-mono text-[10px] uppercase text-body">
              {rec.domain_cluster}
            </span>
            <span className="px-2 py-0.5 rounded-sm border border-hairline bg-white font-mono text-[10px] uppercase text-ink">
              {rec.typical_duration_weeks}W TRACK
            </span>
            {!isFirmMatch && coldStartFallback && (
              <span className="px-2 py-0.5 rounded-sm border border-semantic-warning/40 bg-semantic-warning-bg font-mono text-[10px] uppercase text-semantic-warning">
                CLUSTER FALLBACK
              </span>
            )}
          </div>

          <h2 className="text-[18px] font-medium tracking-[-0.01em] text-ink">
            {rec.company} · {rec.role}
          </h2>
          <div className="font-mono text-[11px] text-body">
            TRACK: {rec.program_track}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span
            className={`px-2.5 py-0.5 rounded-sm border font-mono text-[11px] uppercase ${outcomeClass}`}
          >
            {rec.ppo_outcome}
          </span>
          <Link
            href={`/charter?company=${encodeURIComponent(rec.company)}&role=${encodeURIComponent(rec.role)}`}
            className="px-2.5 py-1 rounded-sm bg-primary text-on-primary font-mono text-[10px] uppercase tracking-[0.05em] hover:opacity-90 active:scale-[0.97] transition-all"
          >
            Build Charter
          </Link>
        </div>
      </div>

      {/* Project Context + Rubric Weights Strip */}
      <div className="px-5 py-3.5 border-b border-hairline space-y-3">
        {rec.project_context && (
          <p className="text-[14px] text-body leading-[1.45]">
            {rec.project_context}
          </p>
        )}

        {weightEntries.length > 0 && (
          <div>
            <div className="mono-eyebrow text-body-muted mb-2">
              EVALUATION RUBRIC WEIGHTS (100%)
            </div>
            <div className="flex h-2 w-full rounded-sm overflow-hidden border border-hairline bg-zinc-100">
              {weightEntries.map(([label, pct], wIdx) => {
                const bg =
                  wIdx === 0
                    ? "bg-ink"
                    : wIdx === 1
                    ? "bg-accent-mint"
                    : wIdx === 2
                    ? "bg-accent-periwinkle"
                    : "bg-zinc-400";
                return (
                  <div
                    key={label}
                    style={{ width: `${pct}%` }}
                    className={`${bg} border-r border-white last:border-r-0`}
                    title={`${label}: ${pct}%`}
                  />
                );
              })}
            </div>
            <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1">
              {weightEntries.map(([label, pct], wIdx) => {
                const dot =
                  wIdx === 0
                    ? "bg-ink"
                    : wIdx === 1
                    ? "bg-accent-mint border border-ink/30"
                    : wIdx === 2
                    ? "bg-accent-periwinkle"
                    : "bg-zinc-400";
                return (
                  <span
                    key={label}
                    className="inline-flex items-center gap-1.5 font-mono text-[11px] text-ink"
                  >
                    <span className={`w-2 h-2 rounded-sm ${dot}`} />
                    <span>{label}:</span>
                    <span className="font-medium">{pct}%</span>
                  </span>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* 3-Column Benchmark Body */}
      <div className="grid grid-cols-1 lg:grid-cols-3 divide-y lg:divide-y-0 lg:divide-x divide-hairline">
        {/* Column 1: PPO Evaluation Criteria */}
        <div className="p-5">
          <div className="mono-eyebrow text-body mb-2.5">
            PPO Evaluation Criteria
          </div>
          <ul className="space-y-2">
            {rec.ppo_criteria.map((c, cIdx) => (
              <li
                key={cIdx}
                className="flex items-start gap-2 text-[14px] text-ink leading-[1.45]"
              >
                <CheckCircle2 className="w-3.5 h-3.5 text-semantic-success shrink-0 mt-1" />
                <span>{c}</span>
              </li>
            ))}
          </ul>
        </div>

        {/* Column 2: Unwritten Rules & Lead 1:1 Question */}
        <div className="p-5">
          <div className="mono-eyebrow text-body mb-2.5">
            Unwritten Rules &amp; Norms
          </div>
          <ul className="space-y-2">
            {rec.unwritten_rules.map((u, uIdx) => (
              <li
                key={uIdx}
                className="text-[14px] text-ink leading-[1.45] pl-3 border-l-2 border-hairline"
              >
                {u}
              </li>
            ))}
          </ul>
          {rec.manager_1on1_questions?.[0] && (
            <div className="mt-4 p-3 rounded-sm bg-zinc-50 border border-hairline">
              <div className="mono-eyebrow text-body-muted mb-1">
                TOP WEEK-1 MANAGER 1:1 QUESTION
              </div>
              <p className="text-[13px] text-ink italic">
                &ldquo;{rec.manager_1on1_questions[0]}&rdquo;
              </p>
            </div>
          )}
        </div>

        {/* Column 3: Tabbed Stage Pitfalls + Tools & Frameworks */}
        <div className="p-5 flex flex-col justify-between gap-4">
          <div>
            <div className="mono-eyebrow text-body mb-2.5">
              Stage-Wise Pitfalls
            </div>

            <div className="inline-flex p-0.5 rounded-sm bg-hairline gap-0.5 mb-3">
              {pitfallTabs.map((t) => {
                const active = pitfallTab === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setPitfallTab(t.id)}
                    className={`px-2.5 py-1 rounded-sm font-mono text-[10px] uppercase tracking-[0.04em] cursor-pointer transition-colors ${
                      active
                        ? "bg-primary text-white"
                        : "text-body hover:text-ink"
                    }`}
                  >
                    {t.label}
                  </button>
                );
              })}
            </div>

            <AnimatePresence mode="wait">
              <motion.div
                key={pitfallTab}
                initial={{ opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -3 }}
                transition={{ duration: 0.14 }}
                className="p-3 rounded-sm border border-hairline bg-zinc-50/70 text-[13px] text-ink leading-[1.45]"
              >
                {pitfallTab === "week_1_2"
                  ? rec.stage_pitfalls.week_1_2
                  : pitfallTab === "mid_review"
                  ? rec.stage_pitfalls.mid_review
                  : rec.stage_pitfalls.final_review}
              </motion.div>
            </AnimatePresence>
          </div>

          {rec.day1_tools_and_frameworks.length > 0 && (
            <div>
              <div className="mono-eyebrow text-body-muted mb-1.5 inline-flex items-center gap-1">
                <Wrench className="w-3 h-3" /> TOOLS &amp; FRAMEWORKS
              </div>
              <div className="flex flex-wrap gap-1.5">
                {rec.day1_tools_and_frameworks.map((tool) => (
                  <span
                    key={tool}
                    className="px-2 py-0.5 rounded-sm border border-hairline bg-white font-mono text-[10px] text-ink"
                  >
                    {tool}
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Primary Sources Footer */}
      {rec.primary_sources && rec.primary_sources.length > 0 && (
        <div className="px-5 py-2.5 border-t border-hairline bg-zinc-50/40 flex flex-wrap items-center gap-x-4 gap-y-1">
          <span className="mono-eyebrow text-body-muted">SOURCES:</span>
          {rec.primary_sources.map((src, sIdx) => (
            <a
              key={sIdx}
              href={src.url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 font-mono text-[11px] text-ink hover:underline"
            >
              <span className="truncate max-w-[260px] sm:max-w-xs">{src.title}</span>
              <ExternalLink className="w-3 h-3 shrink-0 text-body" />
            </a>
          ))}
        </div>
      )}
    </motion.article>
  );
}

export function ExplorerClient({
  initialData,
  initialCompany,
  initialRole,
  initialDomain,
}: ExplorerClientProps) {
  const [data, setData] = useState<BenchmarkResponse>(initialData);
  const [company, setCompany] = useState(initialCompany);
  const [role, setRole] = useState(initialRole);
  const [domain, setDomain] = useState(initialDomain);
  const [loadingFilters, setLoadingFilters] = useState(false);

  // Grounded RAG Copilot state
  const [query, setQuery] = useState("");
  const [askingAI, setAskingAI] = useState(false);
  const [qaResult, setQaResult] = useState<
    (QAResponse & { retrieved_records?: SeniorOutcome[] }) | null
  >(null);
  const [showTrace, setShowTrace] = useState(false);
  const [highlightedRecordId, setHighlightedRecordId] = useState<string | null>(null);

  // Dynamic cascading options derived 100% from loaded tracks
  const availableCompanies = useMemo(() => {
    const filteredTracks =
      domain === "All"
        ? data.tracks
        : data.tracks.filter((t) => t.domain_cluster === domain);
    return Array.from(new Set(filteredTracks.map((t) => t.company))).sort();
  }, [data.tracks, domain]);

  const availableRoles = useMemo(() => {
    let filteredTracks = data.tracks;
    if (domain !== "All") {
      filteredTracks = filteredTracks.filter((t) => t.domain_cluster === domain);
    }
    if (company !== "All") {
      filteredTracks = filteredTracks.filter((t) => t.company === company);
    }
    return Array.from(new Set(filteredTracks.map((t) => t.role))).sort();
  }, [data.tracks, domain, company]);

  const fetchBenchmarks = async (
    nextCompany: string,
    nextRole: string,
    nextDomain: string
  ) => {
    setLoadingFilters(true);
    try {
      const params = new URLSearchParams();
      if (nextCompany) params.set("company", nextCompany);
      if (nextRole) params.set("role", nextRole);
      if (nextDomain) params.set("domain_cluster", nextDomain);

      const res = await fetch(`/api/benchmarks?${params.toString()}`);
      if (res.ok) {
        const json = (await res.json()) as BenchmarkResponse;
        setData(json);
      }
    } finally {
      setLoadingFilters(false);
    }
  };

  const handleDomainChange = (nextDomain: string) => {
    const matchingTracks =
      nextDomain === "All"
        ? data.tracks
        : data.tracks.filter((t) => t.domain_cluster === nextDomain);
    const nextCompanies = Array.from(new Set(matchingTracks.map((t) => t.company)));
    const nextCompany = nextCompanies.includes(company) ? company : "All";
    const nextRoles = Array.from(
      new Set(
        matchingTracks
          .filter((t) => nextCompany === "All" || t.company === nextCompany)
          .map((t) => t.role)
      )
    );
    const nextRole = nextRoles.includes(role) ? role : "All";

    setDomain(nextDomain);
    setCompany(nextCompany);
    setRole(nextRole);
    fetchBenchmarks(nextCompany, nextRole, nextDomain);
  };

  const handleCompanyChange = (nextCompany: string) => {
    const matchingTracks = data.tracks.filter(
      (t) =>
        (domain === "All" || t.domain_cluster === domain) &&
        (nextCompany === "All" || t.company === nextCompany)
    );
    const nextRoles = Array.from(new Set(matchingTracks.map((t) => t.role)));
    // Auto-select single role when company has 1 track, else keep or default to All
    const nextRole =
      nextCompany !== "All" && nextRoles.length === 1
        ? nextRoles[0]
        : nextRoles.includes(role)
        ? role
        : "All";

    setCompany(nextCompany);
    setRole(nextRole);
    fetchBenchmarks(nextCompany, nextRole, domain);
  };

  const handleRoleChange = (nextRole: string) => {
    setRole(nextRole);
    fetchBenchmarks(company, nextRole, domain);
  };

  const applyPreset = (presetDomain: string, presetCompany: string, presetRole: string) => {
    setDomain(presetDomain);
    setCompany(presetCompany);
    setRole(presetRole);
    fetchBenchmarks(presetCompany, presetRole, presetDomain);
  };

  const handleAskCopilot = async (e?: React.FormEvent, presetQuery?: string) => {
    if (e) e.preventDefault();
    const activeQuery = (presetQuery ?? query).trim();
    if (!activeQuery) return;
    if (presetQuery) setQuery(presetQuery);

    setAskingAI(true);
    setHighlightedRecordId(null);
    try {
      const res = await fetch("/api/qa", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          query: activeQuery,
          company,
          role,
          domain_cluster: domain,
        }),
      });
      const json = await res.json();
      if (res.ok) {
        setQaResult(json);
        setShowTrace(false);
      }
    } finally {
      setAskingAI(false);
    }
  };

  const scrollToRecord = (id: string) => {
    setHighlightedRecordId(id);
    const el = document.getElementById(`outcome-card-${id}`);
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "center" });
    }
  };

  const activeCompanyForAction =
    company !== "All" ? company : data.blended_records[0]?.company || "IBM";
  const activeRoleForAction =
    role !== "All"
      ? role
      : data.blended_records[0]?.role || "Product Management Intern - Software";

  const convertedCount = data.blended_records.filter(
    (r) => r.ppo_outcome === "Converted"
  ).length;
  const conversionRate =
    data.blended_records.length > 0
      ? Math.round((convertedCount / data.blended_records.length) * 100)
      : 0;

  return (
    <div className="flex-1 flex flex-col">
      {/* Dark Midnight-Navy AI Copilot Hero Band */}
      <section className="relative bg-canvas-dark text-on-dark border-b border-hairline-dark">
        <div className="h-[3px] w-full together-gradient-bar" />
        <AIShimmerBar
          active={askingAI}
          label="SYNTHESIZING VERIFIED SENIOR RECORDS WITH GEMINI..."
          dark
        />

        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 sm:py-10">
          {/* Live Coverage Banner */}
          <div className="mb-4 inline-flex flex-wrap items-center gap-2 px-3 py-1 rounded-sm border border-hairline-dark bg-surface-dark-soft font-mono text-[11px] uppercase tracking-[0.05em] text-accent-mint">
            <span>{data.library_stats.total_records} RECORDS</span>
            <span className="text-on-dark-muted">·</span>
            <span>{data.library_stats.unique_tracks} ROLE TRACKS</span>
            <span className="text-on-dark-muted">·</span>
            <span>{data.library_stats.total_domains} DOMAINS</span>
          </div>

          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-6">
            <div>
              <span className="mono-eyebrow text-accent-periwinkle">
                GROUNDED RAG COPILOT · ZERO GENERIC HR ADVICE
              </span>
              <h1 className="mt-2 text-[28px] sm:text-[40px] font-medium tracking-[-0.025em] leading-[1.12] text-white">
                Ask Verified Seniors
              </h1>
              <p className="mt-2 text-[15px] text-on-dark-muted max-w-2xl">
                Answers are strictly grounded in anonymized senior PPO records, evaluation rubric weights, and stage pitfalls—with inline{" "}
                <span className="font-mono text-accent-mint">[S]</span> /{" "}
                <span className="font-mono text-accent-mint">[P]</span> citations and primary source links.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              <Link
                href={`/charter?company=${encodeURIComponent(activeCompanyForAction)}&role=${encodeURIComponent(activeRoleForAction)}`}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-sm bg-accent-mint text-ink mono-btn hover:-translate-y-[1px] hover:opacity-90 active:scale-[0.97] transition-all"
              >
                <FileText className="w-3.5 h-3.5" />
                Build Charter
              </Link>
              <Link
                href={`/skills?company=${encodeURIComponent(activeCompanyForAction)}&role=${encodeURIComponent(activeRoleForAction)}`}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-sm border border-hairline-dark bg-surface-dark-soft hover:bg-surface-dark-hover text-white mono-btn active:scale-[0.97] transition-all"
              >
                <ListChecks className="w-3.5 h-3.5 text-accent-mint" />
                Day-1 Skills
              </Link>
            </div>
          </div>

          {/* 100% Dynamic Cascading Filter Strip */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-4">
            <div>
              <label className="block mono-eyebrow text-on-dark-muted mb-1.5">
                Domain Cluster ({data.domains.length})
              </label>
              <select
                value={domain}
                onChange={(e) => handleDomainChange(e.target.value)}
                className="w-full px-3 py-2.5 rounded-sm border border-hairline-dark bg-surface-dark-soft text-white text-[14px] focus:outline-none focus:border-accent-mint"
              >
                <option value="All">All {data.domains.length} Domains</option>
                {data.domains.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block mono-eyebrow text-on-dark-muted mb-1.5">
                Target Company ({availableCompanies.length})
              </label>
              <select
                value={company}
                onChange={(e) => handleCompanyChange(e.target.value)}
                className="w-full px-3 py-2.5 rounded-sm border border-hairline-dark bg-surface-dark-soft text-white text-[14px] focus:outline-none focus:border-accent-mint"
              >
                <option value="All">All Firms ({availableCompanies.length})</option>
                {availableCompanies.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block mono-eyebrow text-on-dark-muted mb-1.5">
                Target Role ({availableRoles.length})
              </label>
              <select
                value={role}
                onChange={(e) => handleRoleChange(e.target.value)}
                className="w-full px-3 py-2.5 rounded-sm border border-hairline-dark bg-surface-dark-soft text-white text-[14px] focus:outline-none focus:border-accent-mint"
              >
                <option value="All">All Roles ({availableRoles.length})</option>
                {availableRoles.map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Quick Track Presets (Demonstrating Full Firm n=3 vs Cold-Start Fallback n=2) */}
          <div className="flex flex-wrap items-center gap-2 mb-5">
            <span className="mono-eyebrow text-on-dark-muted mr-1">QUICK TRACKS:</span>
            <button
              type="button"
              onClick={() =>
                applyPreset("Systems", "IBM", "Product Management Intern - Software")
              }
              className="px-2.5 py-1 rounded-sm border border-hairline-dark bg-surface-dark-soft hover:border-accent-mint font-mono text-[11px] text-white cursor-pointer"
            >
              IBM · PM Software (n=3 Full)
            </button>
            <button
              type="button"
              onClick={() =>
                applyPreset("Systems", "Salesforce", "Product Management Intern")
              }
              className="px-2.5 py-1 rounded-sm border border-hairline-dark bg-surface-dark-soft hover:border-accent-mint font-mono text-[11px] text-white cursor-pointer"
            >
              Salesforce · PM (n=2 Fallback)
            </button>
            <button
              type="button"
              onClick={() =>
                applyPreset("Finance", "Goldman Sachs", "Compliance Intern")
              }
              className="px-2.5 py-1 rounded-sm border border-hairline-dark bg-surface-dark-soft hover:border-accent-mint font-mono text-[11px] text-white cursor-pointer"
            >
              Goldman Sachs · Compliance (n=3)
            </button>
            <button
              type="button"
              onClick={() =>
                applyPreset("Operations", "Tata Steel", "Operations Intern")
              }
              className="px-2.5 py-1 rounded-sm border border-hairline-dark bg-surface-dark-soft hover:border-accent-mint font-mono text-[11px] text-white cursor-pointer"
            >
              Tata Steel · Operations (n=3)
            </button>
            <button
              type="button"
              onClick={() => applyPreset("All", "All", "All")}
              className="px-2.5 py-1 rounded-sm border border-hairline-dark bg-surface-dark-soft hover:border-white/40 font-mono text-[11px] text-on-dark-muted cursor-pointer"
            >
              Browse All ({data.library_stats.total_records})
            </button>
          </div>

          {/* Ask Verified Seniors Copilot Input Bar */}
          <form onSubmit={(e) => handleAskCopilot(e)} className="flex flex-col sm:flex-row gap-2.5">
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={`Ask about ${activeCompanyForAction} ${activeRoleForAction} PPO criteria, rubric weights, or Converted vs Not Converted patterns...`}
              className="flex-1 px-4 py-3 rounded-sm border border-hairline-dark bg-surface-dark-soft text-white placeholder:text-on-dark-muted/70 text-[15px] focus:outline-none focus:border-accent-mint transition-colors"
            />
            <motion.button
              whileTap={{ scale: 0.97 }}
              type="submit"
              disabled={askingAI || !query.trim()}
              className="px-5 py-3 rounded-sm bg-accent-mint text-ink mono-btn inline-flex items-center justify-center gap-2 hover:-translate-y-[1px] hover:opacity-90 disabled:opacity-50 transition-all cursor-pointer shrink-0"
            >
              <Sparkles className="w-3.5 h-3.5" />
              {askingAI ? "GROUNDING..." : "ASK VERIFIED SENIORS"}
            </motion.button>
          </form>

          {/* Suggested Prompts + Guardrail Refusal Demo Trigger */}
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <span className="mono-eyebrow text-on-dark-muted mr-1">TRY:</span>
            <button
              type="button"
              onClick={() =>
                handleAskCopilot(
                  undefined,
                  `What separates Converted performers from PPI / Waitlisted or Not Converted outcomes in ${activeCompanyForAction} ${activeRoleForAction}?`
                )
              }
              className="px-2.5 py-1 rounded-sm border border-hairline-dark bg-surface-dark-soft hover:border-white/30 text-[12px] text-on-dark-muted hover:text-white transition-colors cursor-pointer"
            >
              Converted vs. Waitlisted patterns
            </button>
            <button
              type="button"
              onClick={() =>
                handleAskCopilot(
                  undefined,
                  `Which rubric weights and Week 1-2 pitfalls matter most in ${activeRoleForAction}?`
                )
              }
              className="px-2.5 py-1 rounded-sm border border-hairline-dark bg-surface-dark-soft hover:border-white/30 text-[12px] text-on-dark-muted hover:text-white transition-colors cursor-pointer"
            >
              Rubric weights &amp; Week 1–2 pitfalls
            </button>
            <button
              type="button"
              onClick={() =>
                handleAskCopilot(
                  undefined,
                  "What is the office dress code and how should I negotiate my stipend?"
                )
              }
              className="px-2.5 py-1 rounded-sm border border-semantic-error/40 bg-surface-dark-soft hover:border-semantic-error text-[12px] text-red-300 transition-colors cursor-pointer"
            >
              Test Refusal Gate (Dress Code / Stipend)
            </button>
          </div>

          {/* Grounded RAG Response + Grounding Trace */}
          <AnimatePresence mode="wait">
            {qaResult && (
              <motion.div
                key={qaResult.answer.slice(0, 32)}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
                className="mt-6"
              >
                {qaResult.is_refusal ? (
                  <div className="p-5 rounded-sm border border-semantic-error bg-semantic-error-bg text-ink">
                    <div className="flex items-start gap-3">
                      <AlertOctagon className="w-5 h-5 text-semantic-error shrink-0 mt-0.5" />
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="mono-eyebrow text-semantic-error">
                            GUARDRAIL REFUSAL · OUT OF SCOPE / UNSUPPORTED
                          </span>
                          <span className="px-2 py-0.5 rounded-sm bg-white border border-semantic-error/30 font-mono text-[10px] uppercase text-ink">
                            {qaResult.ai_mode === "live_gemini"
                              ? "LIVE GEMINI AI"
                              : "LOCAL GUARDRAIL"}
                          </span>
                        </div>
                        <p className="mt-2 text-[15px] font-medium text-ink leading-[1.45]">
                          {qaResult.answer}
                        </p>
                        {qaResult.refusal_reason && (
                          <p className="mt-1.5 font-mono text-[12px] text-semantic-error">
                            Reason: {qaResult.refusal_reason}
                          </p>
                        )}
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="rounded-sm border border-hairline-dark bg-surface-dark-soft overflow-hidden">
                    <div className="p-5 sm:p-6">
                      <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                        <div className="flex items-center gap-2">
                          <span className="mono-eyebrow text-accent-mint">
                            GROUNDED SYNTHESIS
                          </span>
                          <span className="px-2 py-0.5 rounded-sm border border-hairline-dark bg-canvas-dark font-mono text-[10px] uppercase text-on-dark-muted">
                            {qaResult.ai_mode === "live_gemini"
                              ? "LIVE GEMINI AI"
                              : "LOCAL FALLBACK"}
                          </span>
                        </div>
                        <span className="font-mono text-[11px] text-on-dark-muted">
                          GROUNDED IN {qaResult.grounding_summary.firm_n} FIRM +{" "}
                          {qaResult.grounding_summary.cluster_n} CLUSTER RECORDS
                        </span>
                      </div>

                      <div className="text-[15px] text-white/95 leading-[1.6] whitespace-pre-line">
                        {qaResult.answer}
                      </div>

                      {/* Inline Clickable Citation Chips */}
                      {qaResult.cited_records.length > 0 && (
                        <div className="mt-4 pt-4 border-t border-hairline-dark flex flex-wrap items-center gap-2">
                          <span className="mono-eyebrow text-on-dark-muted">
                            CITATIONS:
                          </span>
                          {qaResult.cited_records.map((c) => (
                            <button
                              key={c.id}
                              type="button"
                              onClick={() => scrollToRecord(c.id)}
                              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-sm border border-hairline-dark bg-canvas-dark hover:border-accent-mint font-mono text-[11px] text-accent-mint transition-colors cursor-pointer"
                            >
                              <span>[{c.source_tag}]</span>
                              <span className="text-white">{c.company}</span>
                              <span className="text-on-dark-muted">· {c.ppo_outcome}</span>
                            </button>
                          ))}
                        </div>
                      )}
                    </div>

                    {/* Collapsible Grounding Trace Drawer with Clickable Primary Sources */}
                    <div className="border-t border-hairline-dark bg-canvas-dark">
                      <button
                        type="button"
                        onClick={() => setShowTrace((v) => !v)}
                        className="w-full px-5 py-2.5 flex items-center justify-between text-left font-mono text-[11px] uppercase tracking-[0.06em] text-accent-periwinkle hover:text-white transition-colors cursor-pointer"
                      >
                        <span className="inline-flex items-center gap-2">
                          <Code2 className="w-3.5 h-3.5" />
                          Grounding Trace ({qaResult.retrieved_records?.length ?? 0} retrieved records &amp; primary sources)
                        </span>
                        <ChevronDown
                          className={`w-4 h-4 transition-transform duration-200 ${
                            showTrace ? "rotate-180" : ""
                          }`}
                        />
                      </button>

                      <AnimatePresence>
                        {showTrace && qaResult.retrieved_records && (
                          <motion.div
                            initial={{ height: 0, opacity: 0 }}
                            animate={{ height: "auto", opacity: 1 }}
                            exit={{ height: 0, opacity: 0 }}
                            transition={{ duration: 0.22, ease: "easeOut" }}
                            className="overflow-hidden border-t border-hairline-dark"
                          >
                            <div className="p-4 space-y-3 font-mono text-[12px] text-on-dark-muted max-h-96 overflow-y-auto">
                              {qaResult.retrieved_records.map((rec) => (
                                <div
                                  key={rec.id}
                                  className="p-3 rounded-sm border border-hairline-dark bg-surface-dark-soft/70 space-y-1.5"
                                >
                                  <div className="flex flex-wrap items-center gap-2 text-white">
                                    <span className="text-accent-mint">
                                      [{rec.source_tag}]
                                    </span>
                                    <span>
                                      {rec.company} — {rec.role}
                                    </span>
                                    <span className="text-accent-periwinkle">
                                      · {rec.program_track}
                                    </span>
                                    <span className="text-on-dark-muted">
                                      ({rec.ppo_outcome})
                                    </span>
                                  </div>
                                  <div className="text-[11px] text-on-dark-muted">
                                    CRITERIA: {rec.ppo_criteria[0]}
                                  </div>
                                  {rec.primary_sources && rec.primary_sources.length > 0 && (
                                    <div className="pt-1 flex flex-wrap gap-3">
                                      {rec.primary_sources.map((src, sIdx) => (
                                        <a
                                          key={sIdx}
                                          href={src.url}
                                          target="_blank"
                                          rel="noopener noreferrer"
                                          className="inline-flex items-center gap-1 text-[11px] text-accent-mint hover:underline"
                                        >
                                          <span>{src.title}</span>
                                          <ExternalLink className="w-3 h-3" />
                                        </a>
                                      ))}
                                    </div>
                                  )}
                                </div>
                              ))}
                            </div>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>
                  </div>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </section>

      {/* Main White Benchmark Workspace */}
      <main className="flex-1 bg-canvas py-8 px-4 sm:px-6">
        <div className="max-w-7xl mx-auto">
          {/* Top Confidence & Sample Size Tiles */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-6">
            <div className="p-4 rounded-sm bg-accent-mint text-ink">
              <div className="mono-eyebrow text-ink/70">VERIFIED SAMPLE SIZE</div>
              <div className="mt-1 text-[26px] font-medium tracking-[-0.02em]">
                n = {data.total_n}
              </div>
              <div className="mt-0.5 font-mono text-[11px] text-ink/75">
                {data.firm_n} firm + {data.cluster_n} cluster
              </div>
            </div>

            <div className="p-4 rounded-sm bg-accent-periwinkle text-ink">
              <div className="mono-eyebrow text-ink/70">BENCHMARK MODE</div>
              <div className="mt-1 text-[22px] font-medium tracking-[-0.02em]">
                {data.cold_start_fallback
                  ? "2-Tier Fallback"
                  : data.firm_n >= 3
                  ? "Full Firm"
                  : "Library View"}
              </div>
              <div className="mt-0.5 font-mono text-[11px] text-ink/75">
                {data.firm_n >= 3
                  ? `n = ${data.firm_n} VERIFIED RECORDS`
                  : `n = ${data.firm_n} (<3 THRESHOLD)`}
              </div>
            </div>

            <div className="p-4 rounded-sm border border-hairline bg-canvas">
              <div className="mono-eyebrow text-body">PPO CONVERSION RATE</div>
              <div className="mt-1 text-[26px] font-medium tracking-[-0.02em] text-ink">
                {conversionRate}%
              </div>
              <div className="mt-0.5 font-mono text-[11px] text-body">
                {convertedCount}/{data.blended_records.length} CONVERTED
              </div>
            </div>

            <div className="p-4 rounded-sm border border-hairline bg-canvas flex flex-col justify-between">
              <div className="mono-eyebrow text-body">NEXT EXECUTION STEP</div>
              <Link
                href={`/charter?company=${encodeURIComponent(activeCompanyForAction)}&role=${encodeURIComponent(activeRoleForAction)}`}
                className="mt-2 inline-flex items-center justify-between px-3 py-2 rounded-sm bg-primary text-on-primary mono-btn hover:opacity-90 active:scale-[0.97] transition-all"
              >
                <span>BUILD CHARTER</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>

          {/* Full Firm vs 2-Tier Cold-Start Transparency Banner */}
          {data.cold_start_fallback ? (
            <div className="mb-6 p-4 rounded-sm border border-semantic-warning/30 bg-semantic-warning-bg flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-start gap-2.5">
                <Layers className="w-4 h-4 text-semantic-warning shrink-0 mt-0.5" />
                <div>
                  <div className="mono-eyebrow text-semantic-warning">
                    2-TIER COLD-START FALLBACK · n = {data.firm_n} FIRM +{" "}
                    {data.cluster_n} CLUSTER RECORDS
                  </div>
                  <p className="mt-1 text-[14px] text-ink">
                    {company !== "All" ? company : "This track"} +{" "}
                    {role !== "All" ? role : "role"} has{" "}
                    <strong>{data.firm_n}</strong> firm-specific record(s) (below{" "}
                    <code>n ≥ 3</code>). Automatically blended same-domain cluster records with explicit{" "}
                    <span className="font-mono">[S]</span> /{" "}
                    <span className="font-mono">[P]</span> provenance badges.
                  </p>
                </div>
              </div>
              <span className="px-2.5 py-1 rounded-sm bg-white border border-semantic-warning/30 font-mono text-[11px] uppercase text-ink shrink-0">
                n = {data.firm_n} FIRM + CLUSTER FALLBACK
              </span>
            </div>
          ) : (
            company !== "All" &&
            data.firm_n >= 3 && (
              <div className="mb-6 p-4 rounded-sm border border-semantic-success/30 bg-semantic-success-bg flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-semantic-success shrink-0" />
                  <span className="mono-eyebrow text-semantic-success">
                    FULL FIRM BENCHMARK · n = {data.firm_n} VERIFIED RECORDS FOR{" "}
                    {company.toUpperCase()}
                  </span>
                </div>
                <span className="px-2.5 py-1 rounded-sm bg-white border border-semantic-success/30 font-mono text-[11px] uppercase text-ink shrink-0">
                  THRESHOLD MET (n ≥ 3)
                </span>
              </div>
            )
          )}

          {/* Benchmark Records List */}
          {loadingFilters ? (
            <div className="py-12 text-center font-mono text-[12px] uppercase text-body">
              UPDATING BENCHMARK MATRIX...
            </div>
          ) : data.blended_records.length === 0 ? (
            <div className="p-8 rounded-sm border border-hairline text-center">
              <ShieldAlert className="w-6 h-6 text-body mx-auto mb-2" />
              <p className="text-[15px] text-ink font-medium">
                No verified records match that exact filter combination.
              </p>
              <button
                type="button"
                onClick={() => applyPreset("All", "All", "All")}
                className="mt-3 px-4 py-2 rounded-sm bg-primary text-on-primary mono-btn cursor-pointer"
              >
                RESET FILTERS
              </button>
            </div>
          ) : (
            <div className="space-y-5">
              {data.blended_records.map((rec) => {
                const isFirmMatch =
                  company === "All" ||
                  rec.company.toLowerCase() === company.toLowerCase();
                return (
                  <OutcomeCard
                    key={rec.id}
                    rec={rec}
                    isFirmMatch={isFirmMatch}
                    coldStartFallback={data.cold_start_fallback}
                    isHighlighted={highlightedRecordId === rec.id}
                  />
                );
              })}
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
