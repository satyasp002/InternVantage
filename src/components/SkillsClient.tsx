"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  AlertCircle,
  Calendar,
  Check,
  ChevronDown,
  Sparkles,
  Wrench,
} from "lucide-react";
import type { PrepDayPlan, TrackOption } from "@/types";
import { AIShimmerBar } from "@/components/AIShimmerBar";

interface SkillsClientProps {
  initialCompany: string;
  initialRole: string;
  tracks: TrackOption[];
}

interface SkillRow {
  name: string;
  source_tags: string[];
  is_firm_specific: boolean;
}

export function SkillsClient({
  initialCompany,
  initialRole,
  tracks,
}: SkillsClientProps) {
  const [company, setCompany] = useState(initialCompany);
  const [role, setRole] = useState(initialRole);
  const [skills, setSkills] = useState<SkillRow[]>([]);
  const [tools, setTools] = useState<SkillRow[]>([]);
  const [checkedSkills, setCheckedSkills] = useState<string[]>([]);
  const [prepPlan, setPrepPlan] = useState<PrepDayPlan[] | null>(null);
  const [aiMode, setAiMode] = useState<"live_gemini" | "local_fallback" | null>(null);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [planOpen, setPlanOpen] = useState(true);
  const [meta, setMeta] = useState({ firm_n: 0, cluster_n: 0, cold_start_fallback: false });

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

  const loadSkills = useCallback(async (comp: string, rl: string) => {
    setLoading(true);
    try {
      const res = await fetch(
        `/api/skills?company=${encodeURIComponent(comp)}&role=${encodeURIComponent(rl)}`
      );
      if (res.ok) {
        const json = await res.json();
        setSkills(json.skills || []);
        setTools(json.tools_and_frameworks || []);
        setMeta({
          firm_n: json.firm_n ?? 0,
          cluster_n: json.cluster_n ?? 0,
          cold_start_fallback: Boolean(json.cold_start_fallback),
        });

        const storageKey = `iv_skills_v2_${comp}_${rl}`;
        const localRaw =
          typeof window !== "undefined" ? window.localStorage.getItem(storageKey) : null;
        if (json.checked_skills && json.checked_skills.length > 0) {
          setCheckedSkills(json.checked_skills);
        } else if (localRaw) {
          try {
            setCheckedSkills(JSON.parse(localRaw) as string[]);
          } catch {
            setCheckedSkills([]);
          }
        } else {
          setCheckedSkills([]);
        }
        setPrepPlan(json.prep_plan || null);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadSkills(company, role);
  }, [company, role, loadSkills]);

  const toggleSkill = async (skillName: string) => {
    const exists = checkedSkills.includes(skillName);
    const nextChecked = exists
      ? checkedSkills.filter((s) => s !== skillName)
      : [...checkedSkills, skillName];

    setCheckedSkills(nextChecked);
    if (typeof window !== "undefined") {
      window.localStorage.setItem(
        `iv_skills_v2_${company}_${role}`,
        JSON.stringify(nextChecked)
      );
    }

    await fetch("/api/skills", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        company,
        role,
        checked_skills: nextChecked,
      }),
    });
  };

  const uncheckedSkills = skills.filter((s) => !checkedSkills.includes(s.name));
  const readinessPct =
    skills.length > 0 ? Math.round((checkedSkills.length / skills.length) * 100) : 0;

  const handleGeneratePlan = async () => {
    if (uncheckedSkills.length === 0) return;
    setGenerating(true);
    try {
      const res = await fetch("/api/skills/plan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          company,
          role,
          missing_skills: uncheckedSkills.map((s) => s.name),
          tools_and_frameworks: tools.map((t) => t.name),
        }),
      });
      const json = await res.json();
      if (res.ok && json.plan) {
        setPrepPlan(json.plan);
        setAiMode(json.ai_mode);
        setPlanOpen(true);
      }
    } finally {
      setGenerating(false);
    }
  };

  return (
    <div className="flex-1 flex flex-col">
      {/* Dark Top Summary Band */}
      <section className="bg-canvas-dark text-on-dark border-b border-hairline-dark">
        <div className="h-[3px] w-full together-gradient-bar" />
        <AIShimmerBar
          active={generating}
          label="GENERATING 7-DAY DAY-1 PRIORITY SPRINT PLAN WITH GEMINI..."
          dark
        />

        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
            <div>
              <span className="mono-eyebrow text-accent-mint">
                PRE-DAY-1 SKILL &amp; FRAMEWORK CHECKLIST · LIVE GAP DIAGNOSTIC
              </span>
              <h1 className="mt-2 text-[28px] sm:text-[36px] font-medium tracking-[-0.02em] text-white">
                {company} · {role} Readiness
              </h1>
              <p className="mt-1.5 text-[14px] text-on-dark-muted max-w-2xl">
                Check off verified skills you command. Unchecked skills and firm frameworks feed directly into your{" "}
                <span className="text-white font-medium">Gemini 7-Day Sprint Plan</span>.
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
        </div>
      </section>

      {/* Main White Skill Checklist & Frameworks */}
      <main className="flex-1 bg-canvas py-8 px-4 sm:px-6">
        <div className="max-w-6xl mx-auto space-y-8">
          {/* Stat Tiles Row */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="p-5 rounded-sm bg-accent-mint text-ink">
              <div className="flex items-center justify-between">
                <span className="mono-eyebrow text-ink/70">DAY-1 READINESS</span>
                <span className="font-mono text-[12px] font-medium">
                  {checkedSkills.length}/{skills.length} SKILLS
                </span>
              </div>
              <div className="mt-2 text-[32px] font-medium tracking-[-0.025em]">
                {readinessPct}%
              </div>
              <div className="mt-3 h-2 w-full rounded-sm bg-white/70 overflow-hidden">
                <div
                  className="h-full bg-primary transition-all duration-300 ease-out"
                  style={{ width: `${readinessPct}%` }}
                />
              </div>
            </div>

            <div className="p-5 rounded-sm border border-semantic-error/30 bg-semantic-error-bg">
              <div className="flex items-center justify-between">
                <span className="mono-eyebrow text-semantic-error">
                  DAY-1 PRIORITY GAPS
                </span>
                <AlertCircle className="w-4 h-4 text-semantic-error" />
              </div>
              <div className="mt-2 text-[32px] font-medium tracking-[-0.025em] text-ink">
                {uncheckedSkills.length}
              </div>
              <div className="mt-1 text-[13px] text-ink/80">
                {uncheckedSkills.length === 0
                  ? "All senior-verified skills mastered!"
                  : `Unchecked skills flagged for pre-Day-1 sprint`}
              </div>
            </div>

            <div className="p-5 rounded-sm border border-hairline bg-canvas flex flex-col justify-between">
              <div>
                <div className="mono-eyebrow text-body">7-DAY AI SPRINT TRIGGER</div>
                <div className="mt-1 text-[13px] text-body">
                  Grounded in {meta.firm_n} firm + {meta.cluster_n} cluster records &amp; {tools.length} frameworks.
                </div>
              </div>
              <motion.button
                whileTap={{ scale: 0.97 }}
                type="button"
                disabled={uncheckedSkills.length === 0 || generating}
                onClick={handleGeneratePlan}
                className="mt-3 w-full py-2.5 px-4 rounded-sm bg-primary text-on-primary mono-btn inline-flex items-center justify-center gap-2 hover:opacity-90 disabled:opacity-40 transition-all cursor-pointer"
              >
                <Sparkles className="w-3.5 h-3.5" />
                {generating ? "BUILDING SPRINT..." : "GENERATE 7-DAY PREP PLAN"}
              </motion.button>
            </div>
          </div>

          {/* Companion Day-1 Tools & Frameworks Section */}
          {tools.length > 0 && (
            <section className="p-5 rounded-sm border border-hairline bg-zinc-50/60">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                <span className="mono-eyebrow text-ink inline-flex items-center gap-1.5">
                  <Wrench className="w-3.5 h-3.5" />
                  DAY-1 TOOLS &amp; FRAMEWORKS ({tools.length})
                </span>
                <span className="font-mono text-[11px] text-body">
                  PASSED DIRECTLY INTO YOUR 7-DAY GEMINI SPRINT PLAN
                </span>
              </div>
              <div className="flex flex-wrap gap-2">
                {tools.map((tool) => (
                  <span
                    key={tool.name}
                    className={`px-2.5 py-1 rounded-sm border font-mono text-[11px] ${
                      tool.is_firm_specific
                        ? "border-ink/30 bg-white text-ink"
                        : "border-hairline bg-white text-body"
                    }`}
                  >
                    {tool.name}{" "}
                    <span className="text-body-muted">
                      {tool.source_tags.map((t) => `[${t}]`).join("")}
                    </span>
                  </span>
                ))}
              </div>
            </section>
          )}

          {loading ? (
            <div className="py-12 text-center font-mono text-[12px] uppercase text-body">
              LOADING VERIFIED SKILLS MATRIX...
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              {/* Left 7 Cols: Interactive Required Skills Checklist */}
              <div className="lg:col-span-7">
                <div className="mono-eyebrow text-ink mb-3">
                  SENIOR-VERIFIED REQUIRED SKILLS ({skills.length})
                </div>
                <div className="rounded-sm border border-hairline divide-y divide-hairline bg-canvas">
                  {skills.map((skill, idx) => {
                    const checked = checkedSkills.includes(skill.name);
                    return (
                      <motion.div
                        key={skill.name}
                        initial={{ opacity: 0, y: 4 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: Math.min(idx * 0.02, 0.25) }}
                        onClick={() => toggleSkill(skill.name)}
                        className={`p-4 flex items-start gap-3.5 cursor-pointer transition-colors ${
                          checked ? "bg-zinc-50/70" : "hover:bg-zinc-50/40"
                        }`}
                      >
                        <div
                          className={`mt-0.5 w-5 h-5 rounded-sm border flex items-center justify-center shrink-0 transition-colors ${
                            checked
                              ? "bg-primary border-primary text-white"
                              : "border-ink/30 bg-white"
                          }`}
                        >
                          {checked && (
                            <motion.div
                              initial={{ scale: 0.7 }}
                              animate={{ scale: 1 }}
                              transition={{ type: "spring", stiffness: 500, damping: 28 }}
                            >
                              <Check className="w-3.5 h-3.5" />
                            </motion.div>
                          )}
                        </div>

                        <div className="flex-1 min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <span
                              className={`text-[15px] font-medium ${
                                checked ? "line-through text-body-muted" : "text-ink"
                              }`}
                            >
                              {skill.name}
                            </span>
                            {!checked && (
                              <span className="px-2 py-0.5 rounded-sm bg-semantic-error-bg border border-semantic-error/30 font-mono text-[10px] uppercase text-semantic-error">
                                DAY-1 PRIORITY
                              </span>
                            )}
                          </div>
                          <div className="mt-1 flex flex-wrap items-center gap-2 font-mono text-[11px] text-body">
                            <span>
                              {skill.is_firm_specific ? "FIRM-VERIFIED" : "CLUSTER FALLBACK"}
                            </span>
                            <span>·</span>
                            <span>
                              SOURCE: {skill.source_tags.map((t) => `[${t}]`).join(" ")}
                            </span>
                          </div>
                        </div>
                      </motion.div>
                    );
                  })}
                </div>
              </div>

              {/* Right 5 Cols: Unchecked Priority Gaps */}
              <div className="lg:col-span-5">
                <div className="mono-eyebrow text-semantic-error mb-3">
                  UNCHECKED DAY-1 PRIORITIES ({uncheckedSkills.length})
                </div>
                <div className="rounded-sm border border-semantic-error/30 bg-semantic-error-bg/50 p-5">
                  {uncheckedSkills.length === 0 ? (
                    <p className="text-[14px] text-semantic-success font-medium">
                      Zero skill gaps remaining. You are ready for Day 1!
                    </p>
                  ) : (
                    <ul className="space-y-2.5">
                      {uncheckedSkills.map((gap) => (
                        <li
                          key={gap.name}
                          className="p-3 rounded-sm bg-white border border-semantic-error/25 flex items-center justify-between gap-2"
                        >
                          <div>
                            <div className="text-[14px] font-medium text-ink">
                              {gap.name}
                            </div>
                            <div className="font-mono text-[10px] uppercase text-body">
                              {gap.is_firm_specific ? "Firm-Verified" : "Cluster Benchmark"}
                            </div>
                          </div>
                          <span className="px-2 py-0.5 rounded-sm bg-semantic-error text-white font-mono text-[10px] uppercase">
                            GAP
                          </span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* Expandable AI 7-Day Sprint Plan */}
          <AnimatePresence>
            {prepPlan && prepPlan.length > 0 && (
              <motion.section
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                className="rounded-sm border border-hairline overflow-hidden bg-canvas"
              >
                <button
                  type="button"
                  onClick={() => setPlanOpen((v) => !v)}
                  className="w-full px-5 py-4 bg-canvas-dark text-white flex items-center justify-between cursor-pointer"
                >
                  <div className="flex items-center gap-2.5">
                    <Calendar className="w-4 h-4 text-accent-mint" />
                    <span className="mono-btn text-white">
                      AI 7-DAY DAY-1 PRIORITY SPRINT PLAN
                    </span>
                    {aiMode && (
                      <span className="px-2 py-0.5 rounded-sm bg-surface-dark-soft border border-hairline-dark font-mono text-[10px] uppercase text-accent-mint">
                        {aiMode === "live_gemini" ? "LIVE GEMINI AI" : "LOCAL FALLBACK"}
                      </span>
                    )}
                  </div>
                  <ChevronDown
                    className={`w-4 h-4 transition-transform duration-200 ${
                      planOpen ? "rotate-180" : ""
                    }`}
                  />
                </button>

                <AnimatePresence>
                  {planOpen && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: "auto", opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.22 }}
                      className="overflow-hidden"
                    >
                      <div className="divide-y divide-hairline">
                        {prepPlan.map((day) => (
                          <div
                            key={day.day}
                            className="p-5 grid grid-cols-1 md:grid-cols-12 gap-4 items-start"
                          >
                            <div className="md:col-span-2">
                              <span className="inline-block px-2.5 py-1 rounded-sm bg-accent-mint text-ink font-mono text-[11px] font-medium uppercase">
                                DAY 0{day.day}
                              </span>
                              <div className="mt-1.5 font-mono text-[11px] text-body uppercase">
                                {day.focus_skill}
                              </div>
                            </div>
                            <div className="md:col-span-6">
                              <div className="text-[15px] font-medium text-ink">
                                {day.objective}
                              </div>
                              <div className="mt-2 flex flex-wrap gap-1.5">
                                {day.tools_and_frameworks.map((tf) => (
                                  <span
                                    key={tf}
                                    className="px-2 py-0.5 rounded-sm border border-hairline bg-zinc-50 font-mono text-[11px] text-ink"
                                  >
                                    {tf}
                                  </span>
                                ))}
                              </div>
                            </div>
                            <div className="md:col-span-4 p-3 rounded-sm bg-zinc-50 border border-hairline">
                              <div className="mono-eyebrow text-body-muted mb-1">
                                PRACTICE DELIVERABLE
                              </div>
                              <div className="text-[13px] text-ink leading-[1.4]">
                                {day.practice_deliverable}
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </motion.section>
            )}
          </AnimatePresence>
        </div>
      </main>
    </div>
  );
}
