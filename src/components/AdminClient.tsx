"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Check, Eye, EyeOff, ShieldCheck, UserCheck, X } from "lucide-react";
import type { ApprovalStatus, SeniorOutcome, UserProfile } from "@/types";

interface AdminClientProps {
  initialRequests: UserProfile[];
  initialOutcomes: SeniorOutcome[];
}

type AdminTab = "auth_requests" | "moderation";
type StatusFilter = "pending" | "approved" | "rejected" | "all";

export function AdminClient({ initialRequests, initialOutcomes }: AdminClientProps) {
  const [activeTab, setActiveTab] = useState<AdminTab>("auth_requests");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("pending");
  const [requests, setRequests] = useState<UserProfile[]>(initialRequests);
  const [outcomes, setOutcomes] = useState<SeniorOutcome[]>(initialOutcomes);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [toast, setToast] = useState<{ message: string; type: "success" | "error" } | null>(null);

  const showToast = (message: string, type: "success" | "error" = "success") => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3500);
  };

  const counts = {
    pending: requests.filter((r) => r.status === "pending").length,
    approved: requests.filter((r) => r.status === "approved").length,
    rejected: requests.filter((r) => r.status === "rejected").length,
    all: requests.length,
  };

  const filteredRequests =
    statusFilter === "all"
      ? requests
      : requests.filter((r) => r.status === statusFilter);

  const handleDecision = async (id: string, action: "approve" | "reject") => {
    setBusyId(id);
    try {
      const res = await fetch(`/api/admin/auth-requests/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action }),
      });
      const data = await res.json();
      if (!res.ok || !data.request) {
        showToast(data.message || "Update failed", "error");
        return;
      }

      setRequests((prev) =>
        prev.map((item) => (item.id === id ? (data.request as UserProfile) : item))
      );
      showToast(
        action === "approve"
          ? `Approved ${data.request.full_name} (${data.request.roll_no}) — student can now log in.`
          : `Rejected ${data.request.full_name}.`
      );
    } catch {
      showToast("Network error while updating request.", "error");
    } finally {
      setBusyId(null);
    }
  };

  const handleToggleOutcome = async (id: string, current: boolean) => {
    setBusyId(id);
    try {
      const res = await fetch(`/api/admin/outcomes/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ is_pii_verified: !current }),
      });
      const data = await res.json();
      if (!res.ok || !data.outcome) {
        showToast(data.message || "Failed to update record visibility.", "error");
        return;
      }
      setOutcomes((prev) =>
        prev.map((o) => (o.id === id ? (data.outcome as SeniorOutcome) : o))
      );
      showToast(
        !current ? "Outcome restored to public benchmarks." : "Outcome hidden from public views."
      );
    } finally {
      setBusyId(null);
    }
  };

  const statusBadgeClass = (status: ApprovalStatus) => {
    if (status === "approved") {
      return "bg-semantic-success-bg text-semantic-success border-semantic-success/30";
    }
    if (status === "rejected") {
      return "bg-semantic-error-bg text-semantic-error border-semantic-error/30";
    }
    return "bg-semantic-warning-bg text-semantic-warning border-semantic-warning/30";
  };

  return (
    <div className="flex-1 flex flex-col">
      {/* Dark Header Band */}
      <section className="bg-canvas-dark text-on-dark border-b border-hairline-dark">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
            <div>
              <span className="mono-eyebrow text-accent-mint">
                CAMPUS ADMIN GOVERNANCE · STRICT IDENTITY ISOLATION
              </span>
              <h1 className="mt-2 text-[28px] sm:text-[36px] font-medium tracking-[-0.02em] leading-[1.15] text-white">
                Authentication Requests &amp; Anonymity Moderation
              </h1>
              <p className="mt-2 text-[14px] text-on-dark-muted max-w-2xl">
                Student Name, Email, and Roll Number are inspected solely here to gate campus access—never joined to senior outcome records.
              </p>
            </div>

            {/* Stat Callout Tiles */}
            <div className="grid grid-cols-3 gap-3 shrink-0">
              <div className="px-4 py-3 rounded-sm bg-accent-mint text-ink">
                <div className="mono-eyebrow text-ink/70">PENDING</div>
                <div className="mt-1 text-[22px] font-medium tracking-[-0.02em]">
                  {counts.pending}
                </div>
              </div>
              <div className="px-4 py-3 rounded-sm bg-accent-periwinkle text-ink">
                <div className="mono-eyebrow text-ink/70">APPROVED</div>
                <div className="mt-1 text-[22px] font-medium tracking-[-0.02em]">
                  {counts.approved}
                </div>
              </div>
              <div className="px-4 py-3 rounded-sm bg-surface-dark-soft border border-hairline-dark text-white">
                <div className="mono-eyebrow text-on-dark-muted">OUTCOMES</div>
                <div className="mt-1 text-[22px] font-medium tracking-[-0.02em]">
                  {outcomes.filter((o) => o.is_pii_verified).length}
                </div>
              </div>
            </div>
          </div>

          {/* Primary Admin Tabs */}
          <div className="mt-7 inline-flex p-1 rounded-md bg-surface-dark-soft border border-hairline-dark gap-1">
            <button
              type="button"
              onClick={() => setActiveTab("auth_requests")}
              className={`relative px-4 py-2 rounded-sm font-mono text-[12px] uppercase tracking-[0.05em] cursor-pointer transition-colors ${
                activeTab === "auth_requests" ? "text-ink" : "text-on-dark-muted hover:text-white"
              }`}
            >
              {activeTab === "auth_requests" && (
                <motion.span
                  layoutId="admin-main-tab"
                  transition={{ type: "spring", stiffness: 420, damping: 32 }}
                  className="absolute inset-0 bg-white rounded-sm"
                />
              )}
              <span className="relative z-10 inline-flex items-center gap-1.5">
                <UserCheck className="w-3.5 h-3.5" />
                Authentication Requests ({counts.pending})
              </span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab("moderation")}
              className={`relative px-4 py-2 rounded-sm font-mono text-[12px] uppercase tracking-[0.05em] cursor-pointer transition-colors ${
                activeTab === "moderation" ? "text-ink" : "text-on-dark-muted hover:text-white"
              }`}
            >
              {activeTab === "moderation" && (
                <motion.span
                  layoutId="admin-main-tab"
                  transition={{ type: "spring", stiffness: 420, damping: 32 }}
                  className="absolute inset-0 bg-white rounded-sm"
                />
              )}
              <span className="relative z-10 inline-flex items-center gap-1.5">
                <ShieldCheck className="w-3.5 h-3.5" />
                Record Moderation ({outcomes.length})
              </span>
            </button>
          </div>
        </div>
      </section>

      {/* Main White Workspace */}
      <main className="flex-1 bg-canvas py-8 px-4 sm:px-6">
        <div className="max-w-7xl mx-auto">
          {/* Toast Notification */}
          <AnimatePresence>
            {toast && (
              <motion.div
                initial={{ opacity: 0, y: -6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                className={`mb-5 px-4 py-3 rounded-sm border flex items-center justify-between ${
                  toast.type === "error"
                    ? "bg-semantic-error-bg border-semantic-error/30 text-semantic-error"
                    : "bg-semantic-success-bg border-semantic-success/30 text-semantic-success"
                }`}
              >
                <span className="text-[14px] font-medium text-ink">{toast.message}</span>
                <button
                  type="button"
                  onClick={() => setToast(null)}
                  className="mono-eyebrow text-body hover:text-ink cursor-pointer"
                >
                  DISMISS
                </button>
              </motion.div>
            )}
          </AnimatePresence>

          <AnimatePresence mode="wait">
            {activeTab === "auth_requests" ? (
              <motion.div
                key="auth_requests"
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
              >
                {/* Status Filter Pills */}
                <div className="flex flex-wrap items-center justify-between gap-4 mb-5">
                  <div className="inline-flex p-1 rounded-md bg-hairline gap-1">
                    {(["pending", "approved", "rejected", "all"] as StatusFilter[]).map(
                      (status) => {
                        const active = statusFilter === status;
                        return (
                          <button
                            key={status}
                            type="button"
                            onClick={() => setStatusFilter(status)}
                            className={`relative px-3.5 py-1.5 rounded-sm font-mono text-[11px] uppercase tracking-[0.05em] cursor-pointer transition-colors ${
                              active ? "text-white" : "text-body hover:text-ink"
                            }`}
                          >
                            {active && (
                              <motion.span
                                layoutId="admin-status-pill"
                                transition={{ type: "spring", stiffness: 420, damping: 32 }}
                                className="absolute inset-0 bg-primary rounded-sm"
                              />
                            )}
                            <span className="relative z-10">
                              {status} ({counts[status]})
                            </span>
                          </button>
                        );
                      }
                    )}
                  </div>

                  <span className="mono-eyebrow text-body-muted">
                    ANONYMITY GUARDRAIL: NO JOIN TO SENIOR_OUTCOMES
                  </span>
                </div>

                {/* Hairline Data Table */}
                <div className="rounded-sm border border-hairline overflow-x-auto bg-canvas">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-hairline border-b border-hairline">
                        <th className="px-4 py-3 mono-eyebrow text-ink">Full Name</th>
                        <th className="px-4 py-3 mono-eyebrow text-ink">Roll No</th>
                        <th className="px-4 py-3 mono-eyebrow text-ink">Email</th>
                        <th className="px-4 py-3 mono-eyebrow text-ink">Requested Role</th>
                        <th className="px-4 py-3 mono-eyebrow text-ink">Submitted At</th>
                        <th className="px-4 py-3 mono-eyebrow text-ink">Status</th>
                        <th className="px-4 py-3 mono-eyebrow text-ink text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-hairline">
                      {filteredRequests.length === 0 ? (
                        <tr>
                          <td
                            colSpan={7}
                            className="px-4 py-10 text-center text-[14px] text-body"
                          >
                            No student registrations match the selected &ldquo;{statusFilter}&rdquo; filter.
                          </td>
                        </tr>
                      ) : (
                        filteredRequests.map((req, idx) => (
                          <motion.tr
                            key={req.id}
                            initial={{ opacity: 0, y: 4 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ delay: idx * 0.03 }}
                            className="hover:bg-zinc-50/70 transition-colors"
                          >
                            <td className="px-4 py-3.5 text-[14px] font-medium text-ink whitespace-nowrap">
                              {req.full_name}
                            </td>
                            <td className="px-4 py-3.5 font-mono text-[12px] text-ink whitespace-nowrap">
                              {req.roll_no || "—"}
                            </td>
                            <td className="px-4 py-3.5 font-mono text-[12px] text-body whitespace-nowrap">
                              {req.email}
                            </td>
                            <td className="px-4 py-3.5 whitespace-nowrap">
                              <span className="px-2 py-0.5 rounded-sm border border-hairline font-mono text-[11px] uppercase text-ink">
                                {req.role === "senior" ? "Second-Year Senior" : "First-Year Intern"}
                              </span>
                            </td>
                            <td className="px-4 py-3.5 font-mono text-[11px] text-body whitespace-nowrap">
                              {new Date(req.created_at).toLocaleDateString("en-IN", {
                                day: "2-digit",
                                month: "short",
                                year: "numeric",
                              })}
                            </td>
                            <td className="px-4 py-3.5 whitespace-nowrap">
                              <span
                                className={`inline-block px-2 py-0.5 rounded-sm border font-mono text-[11px] uppercase ${statusBadgeClass(
                                  req.status
                                )}`}
                              >
                                {req.status}
                              </span>
                            </td>
                            <td className="px-4 py-3.5 text-right whitespace-nowrap">
                              <div className="inline-flex items-center gap-2">
                                <motion.button
                                  whileTap={{ scale: 0.96 }}
                                  type="button"
                                  disabled={busyId === req.id || req.status === "approved"}
                                  onClick={() => handleDecision(req.id, "approve")}
                                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-sm bg-semantic-success text-white font-mono text-[11px] uppercase tracking-[0.05em] hover:opacity-90 disabled:opacity-40 transition-all cursor-pointer"
                                >
                                  <Check className="w-3 h-3" />
                                  Approve
                                </motion.button>
                                <motion.button
                                  whileTap={{ scale: 0.96 }}
                                  type="button"
                                  disabled={busyId === req.id || req.status === "rejected"}
                                  onClick={() => handleDecision(req.id, "reject")}
                                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-sm bg-semantic-error text-white font-mono text-[11px] uppercase tracking-[0.05em] hover:opacity-90 disabled:opacity-40 transition-all cursor-pointer"
                                >
                                  <X className="w-3 h-3" />
                                  Reject
                                </motion.button>
                              </div>
                            </td>
                          </motion.tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </motion.div>
            ) : (
              <motion.div
                key="moderation"
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
              >
                <div className="mb-4 flex items-center justify-between">
                  <span className="mono-eyebrow text-body">
                    ANONYMIZED OUTCOME RECORDS (ZERO CONTRIBUTOR METADATA)
                  </span>
                </div>
                <div className="rounded-sm border border-hairline overflow-x-auto bg-canvas">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-hairline border-b border-hairline">
                        <th className="px-4 py-3 mono-eyebrow text-ink">Tag</th>
                        <th className="px-4 py-3 mono-eyebrow text-ink">Company / Role</th>
                        <th className="px-4 py-3 mono-eyebrow text-ink">Outcome</th>
                        <th className="px-4 py-3 mono-eyebrow text-ink">Lead Criterion</th>
                        <th className="px-4 py-3 mono-eyebrow text-ink">Visibility</th>
                        <th className="px-4 py-3 mono-eyebrow text-ink text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-hairline">
                      {outcomes.map((o) => (
                        <tr key={o.id} className="hover:bg-zinc-50/70">
                          <td className="px-4 py-3.5">
                            <span
                              className={`px-2 py-0.5 rounded-sm font-mono text-[11px] uppercase ${
                                o.source_tag === "P"
                                  ? "bg-accent-mint text-ink"
                                  : "bg-accent-periwinkle text-ink"
                              }`}
                            >
                              [{o.source_tag}]
                            </span>
                          </td>
                          <td className="px-4 py-3.5 text-[14px] font-medium text-ink">
                            <div>{o.company} · {o.role}</div>
                            <div className="font-mono text-[10px] text-body">{o.domain_cluster} · {o.program_track}</div>
                          </td>
                          <td className="px-4 py-3.5 font-mono text-[11px] uppercase text-body">
                            {o.ppo_outcome}
                          </td>
                          <td className="px-4 py-3.5 text-[13px] text-body max-w-md truncate">
                            {o.ppo_criteria[0]}
                          </td>
                          <td className="px-4 py-3.5 font-mono text-[11px] uppercase">
                            {o.is_pii_verified ? (
                              <span className="text-semantic-success">PUBLISHED</span>
                            ) : (
                              <span className="text-semantic-error">HIDDEN</span>
                            )}
                          </td>
                          <td className="px-4 py-3.5 text-right">
                            <motion.button
                              whileTap={{ scale: 0.97 }}
                              type="button"
                              disabled={busyId === o.id}
                              onClick={() => handleToggleOutcome(o.id, o.is_pii_verified)}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-sm border border-hairline hover:border-ink font-mono text-[11px] uppercase cursor-pointer"
                            >
                              {o.is_pii_verified ? (
                                <>
                                  <EyeOff className="w-3 h-3" /> Hide
                                </>
                              ) : (
                                <>
                                  <Eye className="w-3 h-3" /> Restore
                                </>
                              )}
                            </motion.button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </main>
    </div>
  );
}
