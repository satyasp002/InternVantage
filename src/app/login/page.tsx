"use client";

import { useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import {
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  Lock,
  ShieldAlert,
  Sparkles,
  UserCheck,
  UserPlus,
  XCircle,
} from "lucide-react";
import { AIShimmerBar } from "@/components/AIShimmerBar";
import { FooterWordmark } from "@/components/FooterWordmark";

type AuthTab = "register" | "user" | "admin";

export default function LoginPage() {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<AuthTab>("user");
  const [loading, setLoading] = useState(false);
  const [showDemo, setShowDemo] = useState(false);

  // Register state
  const [regName, setRegName] = useState("");
  const [regEmail, setRegEmail] = useState("");
  const [regRoll, setRegRoll] = useState("");
  const [regRole, setRegRole] = useState<"first_year" | "senior">("first_year");
  const [regPassword, setRegPassword] = useState("");

  // Sign-in state
  const [loginEmail, setLoginEmail] = useState("");
  const [loginPassword, setLoginPassword] = useState("");

  // Feedback banners
  const [statusBanner, setStatusBanner] = useState<{
    type: "pending" | "rejected" | "error" | "success";
    title: string;
    message: string;
  } | null>(null);

  const switchTab = (tab: AuthTab) => {
    setActiveTab(tab);
    setStatusBanner(null);
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatusBanner(null);

    if (!regEmail.trim().toLowerCase().endsWith("@stu.xim.edu.in")) {
      setStatusBanner({
        type: "error",
        title: "Invalid Campus Domain",
        message: "Student registration strictly requires an @stu.xim.edu.in email address.",
      });
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          full_name: regName,
          email: regEmail,
          roll_no: regRoll,
          role: regRole,
          password: regPassword,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setStatusBanner({
          type: "error",
          title: "Registration Blocked",
          message: data.message || "Could not submit registration.",
        });
        return;
      }

      setStatusBanner({
        type: "pending",
        title: "Pending Admin Approval",
        message:
          "Your registration has been dispatched to the Admin Authentication Requests queue. You cannot sign in until an Admin approves your account.",
      });
      setRegPassword("");
    } catch {
      setStatusBanner({
        type: "error",
        title: "Network Error",
        message: "Unable to reach registration endpoint.",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleLogin = async (e: React.FormEvent, mode: "user" | "admin") => {
    e.preventDefault();
    setStatusBanner(null);

    const normalized = loginEmail.trim().toLowerCase();
    if (mode === "user" && !normalized.endsWith("@stu.xim.edu.in")) {
      setStatusBanner({
        type: "error",
        title: "Domain Enforcement",
        message: "Student login strictly requires an @stu.xim.edu.in email.",
      });
      return;
    }
    if (mode === "admin" && !normalized.endsWith("@xim.edu.in")) {
      setStatusBanner({
        type: "error",
        title: "Admin Domain Enforcement",
        message: "Admin login strictly requires an @xim.edu.in email.",
      });
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode,
          email: loginEmail,
          password: loginPassword,
        }),
      });
      const data = await res.json();

      if (!res.ok) {
        if (data.error === "PENDING_APPROVAL") {
          setStatusBanner({
            type: "pending",
            title: "Pending Admin Approval",
            message:
              data.message ||
              "Your account is awaiting verification in the Admin Authentication Requests queue.",
          });
        } else if (data.error === "REJECTED") {
          setStatusBanner({
            type: "rejected",
            title: "Access Declined",
            message: data.message || "Your campus registration request was rejected.",
          });
        } else {
          setStatusBanner({
            type: "error",
            title: "Authentication Failed",
            message: data.message || "Invalid credentials.",
          });
        }
        return;
      }

      router.push(data.redirect_to || "/explorer");
      router.refresh();
    } catch {
      setStatusBanner({
        type: "error",
        title: "Network Error",
        message: "Unable to connect to authentication service.",
      });
    } finally {
      setLoading(false);
    }
  };

  const fillDemo = (tab: AuthTab, email: string, password: string) => {
    switchTab(tab);
    setLoginEmail(email);
    setLoginPassword(password);
  };

  const tabs: { id: AuthTab; label: string; icon: React.ReactNode }[] = [
    { id: "register", label: "Register", icon: <UserPlus className="w-3.5 h-3.5" /> },
    { id: "user", label: "User Sign In", icon: <UserCheck className="w-3.5 h-3.5" /> },
    { id: "admin", label: "Admin Sign In", icon: <Lock className="w-3.5 h-3.5" /> },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-canvas">
      {/* Dark Midnight-Navy Split Header Band */}
      <section className="relative bg-canvas-dark text-on-dark border-b border-hairline-dark overflow-hidden">
        <div className="h-[3px] w-full together-gradient-bar" />
        <div className="max-w-5xl mx-auto px-4 sm:px-6 pt-10 pb-14">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-sm border border-hairline-dark bg-surface-dark-soft font-mono text-[11px] uppercase tracking-[0.05em] text-accent-mint">
              <Sparkles className="w-3 h-3" />
              XIM UNIVERSITY · DOMAIN A3 PPO ENGINE
            </span>
          </div>

          <h1 className="text-[34px] sm:text-[44px] font-medium leading-[1.12] tracking-[-0.03em] text-white max-w-3xl">
            Walk into Day 1 with verified senior PPO benchmarks, not guesswork.
          </h1>
          <p className="mt-4 text-[16px] sm:text-[18px] text-on-dark-muted max-w-2xl leading-[1.45]">
            Campus-gated internship conversion intelligence. Grounded Gemini AI synthesis, zero-PII senior records, and editable Week-1 manager alignment charters.
          </p>
        </div>
      </section>

      {/* Crisp White Auth Workspace */}
      <main className="flex-1 bg-canvas py-10 px-4 sm:px-6">
        <div className="max-w-xl mx-auto">
          <div className="mb-6 flex justify-center">
            <Image
              src="/logo.png"
              alt="InternVantage"
              width={198}
              height={66}
              className="h-11 w-auto"
              priority
            />
          </div>
          <div className="rounded-sm border border-hairline bg-canvas overflow-hidden">
            <AIShimmerBar
              active={loading}
              label="VERIFYING CAMPUS CREDENTIALS..."
              dark={false}
            />

            <div className="p-6 sm:p-8">
              {/* 3-Option Segmented Tab Rail */}
              <div className="p-1 rounded-md bg-hairline grid grid-cols-3 gap-1 mb-6">
                {tabs.map((tab) => {
                  const isActive = activeTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => switchTab(tab.id)}
                      className={`relative py-2.5 px-2 rounded-sm flex items-center justify-center gap-1.5 font-mono text-[11px] sm:text-[12px] uppercase tracking-[0.05em] transition-colors duration-150 cursor-pointer ${
                        isActive ? "text-white" : "text-body hover:text-ink"
                      }`}
                    >
                      {isActive && (
                        <motion.span
                          layoutId="login-auth-tab"
                          transition={{ type: "spring", stiffness: 420, damping: 32 }}
                          className="absolute inset-0 bg-primary rounded-sm"
                        />
                      )}
                      <span className="relative z-10 inline-flex items-center gap-1.5">
                        {tab.icon}
                        <span>{tab.label}</span>
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Status Banner (Pending Approval, Access Declined, Errors) */}
              <AnimatePresence mode="wait">
                {statusBanner && (
                  <motion.div
                    key={statusBanner.title + statusBanner.message}
                    initial={{ opacity: 0, y: -4 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -4 }}
                    transition={{ duration: 0.16 }}
                    className={`mb-6 p-4 rounded-sm border flex items-start gap-3 ${
                      statusBanner.type === "pending"
                        ? "bg-semantic-warning-bg border-semantic-warning/30 text-semantic-warning"
                        : statusBanner.type === "success"
                        ? "bg-semantic-success-bg border-semantic-success/30 text-semantic-success"
                        : "bg-semantic-error-bg border-semantic-error/30 text-semantic-error"
                    }`}
                  >
                    {statusBanner.type === "pending" ? (
                      <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                    ) : statusBanner.type === "success" ? (
                      <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                    ) : (
                      <XCircle className="w-4 h-4 shrink-0 mt-0.5" />
                    )}
                    <div>
                      <div className="mono-eyebrow">{statusBanner.title}</div>
                      <p className="mt-1 text-[14px] text-ink leading-[1.4]">
                        {statusBanner.message}
                      </p>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Animated Tab Panels */}
              <AnimatePresence mode="wait">
                {activeTab === "register" && (
                  <motion.form
                    key="register"
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -4 }}
                    transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
                    onSubmit={handleRegister}
                    className="space-y-4"
                  >
                    <div className="flex items-center justify-between">
                      <span className="mono-eyebrow text-body">
                        NEW STUDENT ONBOARDING
                      </span>
                      <span className="px-2 py-0.5 rounded-sm bg-accent-mint text-ink font-mono text-[10px] uppercase tracking-[0.05em]">
                        @stu.xim.edu.in ONLY
                      </span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block mono-eyebrow text-body mb-1.5">
                          Full Name
                        </label>
                        <input
                          type="text"
                          required
                          value={regName}
                          onChange={(e) => setRegName(e.target.value)}
                          placeholder="Ananya Das"
                          className="w-full px-3 py-2.5 rounded-sm border border-hairline bg-canvas text-[14px] text-ink focus:outline-none focus:border-ink transition-colors"
                        />
                      </div>
                      <div>
                        <label className="block mono-eyebrow text-body mb-1.5">
                          Roll Number
                        </label>
                        <input
                          type="text"
                          required
                          value={regRoll}
                          onChange={(e) => setRegRoll(e.target.value)}
                          placeholder="UM25111"
                          className="w-full px-3 py-2.5 rounded-sm border border-hairline bg-canvas text-[14px] text-ink font-mono uppercase focus:outline-none focus:border-ink transition-colors"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block mono-eyebrow text-body mb-1.5">
                        College Email (@stu.xim.edu.in)
                      </label>
                      <input
                        type="email"
                        required
                        value={regEmail}
                        onChange={(e) => setRegEmail(e.target.value)}
                        placeholder="um25111@stu.xim.edu.in"
                        className="w-full px-3 py-2.5 rounded-sm border border-hairline bg-canvas text-[14px] text-ink focus:outline-none focus:border-ink transition-colors"
                      />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block mono-eyebrow text-body mb-1.5">
                          Cohort Role
                        </label>
                        <select
                          value={regRole}
                          onChange={(e) =>
                            setRegRole(e.target.value as "first_year" | "senior")
                          }
                          className="w-full px-3 py-2.5 rounded-sm border border-hairline bg-canvas text-[14px] text-ink focus:outline-none focus:border-ink transition-colors"
                        >
                          <option value="first_year">First-Year Intern</option>
                          <option value="senior">Second-Year Senior</option>
                        </select>
                      </div>
                      <div>
                        <label className="block mono-eyebrow text-body mb-1.5">
                          Password (min 8 chars)
                        </label>
                        <input
                          type="password"
                          required
                          minLength={8}
                          value={regPassword}
                          onChange={(e) => setRegPassword(e.target.value)}
                          placeholder="••••••••"
                          className="w-full px-3 py-2.5 rounded-sm border border-hairline bg-canvas text-[14px] text-ink focus:outline-none focus:border-ink transition-colors"
                        />
                      </div>
                    </div>

                    <p className="text-[13px] text-body leading-[1.4] border-l-2 border-hairline pl-3">
                      Your Name & Roll No. are visible strictly to the Campus Admin for verification and are <strong>never</strong> linked to anonymized senior records.
                    </p>

                    <motion.button
                      whileTap={{ scale: 0.97 }}
                      type="submit"
                      disabled={loading}
                      className="w-full py-3 px-4 rounded-sm bg-primary text-on-primary mono-btn hover:-translate-y-[1px] hover:opacity-90 transition-all duration-150 cursor-pointer disabled:opacity-50"
                    >
                      {loading ? "SUBMITTING REQUEST..." : "SUBMIT REGISTRATION FOR APPROVAL"}
                    </motion.button>
                  </motion.form>
                )}

                {activeTab === "user" && (
                  <motion.form
                    key="user"
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -4 }}
                    transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
                    onSubmit={(e) => handleLogin(e, "user")}
                    className="space-y-4"
                  >
                    <div className="flex items-center justify-between">
                      <span className="mono-eyebrow text-body">
                        VERIFIED STUDENT SIGN IN
                      </span>
                      <span className="px-2 py-0.5 rounded-sm bg-accent-mint text-ink font-mono text-[10px] uppercase tracking-[0.05em]">
                        @stu.xim.edu.in ONLY
                      </span>
                    </div>

                    <div>
                      <label className="block mono-eyebrow text-body mb-1.5">
                        Student Email (@stu.xim.edu.in)
                      </label>
                      <input
                        type="email"
                        required
                        value={loginEmail}
                        onChange={(e) => setLoginEmail(e.target.value)}
                        placeholder="intern@stu.xim.edu.in"
                        className="w-full px-3 py-2.5 rounded-sm border border-hairline bg-canvas text-[14px] text-ink focus:outline-none focus:border-ink transition-colors"
                      />
                    </div>

                    <div>
                      <label className="block mono-eyebrow text-body mb-1.5">
                        Password
                      </label>
                      <input
                        type="password"
                        required
                        value={loginPassword}
                        onChange={(e) => setLoginPassword(e.target.value)}
                        placeholder="••••••••"
                        className="w-full px-3 py-2.5 rounded-sm border border-hairline bg-canvas text-[14px] text-ink focus:outline-none focus:border-ink transition-colors"
                      />
                    </div>

                    <motion.button
                      whileTap={{ scale: 0.97 }}
                      type="submit"
                      disabled={loading}
                      className="w-full py-3 px-4 rounded-sm bg-primary text-on-primary mono-btn hover:-translate-y-[1px] hover:opacity-90 transition-all duration-150 cursor-pointer disabled:opacity-50"
                    >
                      {loading ? "SIGNING IN..." : "SIGN IN AS STUDENT"}
                    </motion.button>
                  </motion.form>
                )}

                {activeTab === "admin" && (
                  <motion.form
                    key="admin"
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -4 }}
                    transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
                    onSubmit={(e) => handleLogin(e, "admin")}
                    className="space-y-4"
                  >
                    <div className="flex items-center justify-between">
                      <span className="mono-eyebrow text-body">
                        CAMPUS ADMIN PORTAL
                      </span>
                      <span className="px-2 py-0.5 rounded-sm bg-accent-periwinkle text-ink font-mono text-[10px] uppercase tracking-[0.05em]">
                        @xim.edu.in ONLY
                      </span>
                    </div>

                    <div>
                      <label className="block mono-eyebrow text-body mb-1.5">
                        Admin Email (@xim.edu.in)
                      </label>
                      <input
                        type="email"
                        required
                        value={loginEmail}
                        onChange={(e) => setLoginEmail(e.target.value)}
                        placeholder="admin@xim.edu.in"
                        className="w-full px-3 py-2.5 rounded-sm border border-hairline bg-canvas text-[14px] text-ink focus:outline-none focus:border-ink transition-colors"
                      />
                    </div>

                    <div>
                      <label className="block mono-eyebrow text-body mb-1.5">
                        Admin Password
                      </label>
                      <input
                        type="password"
                        required
                        value={loginPassword}
                        onChange={(e) => setLoginPassword(e.target.value)}
                        placeholder="••••••••"
                        className="w-full px-3 py-2.5 rounded-sm border border-hairline bg-canvas text-[14px] text-ink focus:outline-none focus:border-ink transition-colors"
                      />
                    </div>

                    <motion.button
                      whileTap={{ scale: 0.97 }}
                      type="submit"
                      disabled={loading}
                      className="w-full py-3 px-4 rounded-sm bg-primary text-on-primary mono-btn hover:-translate-y-[1px] hover:opacity-90 transition-all duration-150 cursor-pointer disabled:opacity-50"
                    >
                      {loading ? "VERIFYING ADMIN..." : "SIGN IN AS ADMIN"}
                    </motion.button>
                  </motion.form>
                )}
              </AnimatePresence>

              {/* Collapsible Demo Credentials Helper */}
              <div className="mt-6 pt-5 border-t border-hairline">
                <button
                  type="button"
                  onClick={() => setShowDemo((v) => !v)}
                  className="w-full flex items-center justify-between text-left mono-eyebrow text-body hover:text-ink transition-colors cursor-pointer"
                >
                  <span className="inline-flex items-center gap-1.5">
                    <ShieldAlert className="w-3.5 h-3.5" />
                    Demo Credentials (Quick Presentation Helper)
                  </span>
                  <ChevronDown
                    className={`w-4 h-4 transition-transform duration-200 ${
                      showDemo ? "rotate-180" : ""
                    }`}
                  />
                </button>

                <AnimatePresence>
                  {showDemo && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: "auto", opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.2, ease: "easeOut" }}
                      className="overflow-hidden"
                    >
                      <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-2">
                        <button
                          type="button"
                          onClick={() => fillDemo("user", "intern@stu.xim.edu.in", "Intern@123")}
                          className="p-2.5 rounded-sm border border-hairline hover:border-ink/40 text-left transition-colors cursor-pointer"
                        >
                          <div className="mono-eyebrow text-ink">1Y Intern (Approved)</div>
                          <div className="font-mono text-[11px] text-body mt-0.5">
                            intern@stu.xim.edu.in / Intern@123
                          </div>
                        </button>
                        <button
                          type="button"
                          onClick={() => fillDemo("user", "senior@stu.xim.edu.in", "Senior@123")}
                          className="p-2.5 rounded-sm border border-hairline hover:border-ink/40 text-left transition-colors cursor-pointer"
                        >
                          <div className="mono-eyebrow text-ink">2Y Senior (Approved)</div>
                          <div className="font-mono text-[11px] text-body mt-0.5">
                            senior@stu.xim.edu.in / Senior@123
                          </div>
                        </button>
                        <button
                          type="button"
                          onClick={() => fillDemo("admin", "admin@xim.edu.in", "Admin@123")}
                          className="p-2.5 rounded-sm border border-hairline hover:border-ink/40 text-left transition-colors cursor-pointer"
                        >
                          <div className="mono-eyebrow text-ink">Campus Admin</div>
                          <div className="font-mono text-[11px] text-body mt-0.5">
                            admin@xim.edu.in / Admin@123
                          </div>
                        </button>
                        <button
                          type="button"
                          onClick={() => fillDemo("user", "ananya.das@stu.xim.edu.in", "Student@123")}
                          className="p-2.5 rounded-sm border border-semantic-warning/40 bg-semantic-warning-bg/60 hover:border-semantic-warning text-left transition-colors cursor-pointer"
                        >
                          <div className="mono-eyebrow text-semantic-warning">
                            Pending Student (Blocked)
                          </div>
                          <div className="font-mono text-[11px] text-body mt-0.5">
                            ananya.das@stu.xim.edu.in / Student@123
                          </div>
                        </button>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </div>
          </div>
        </div>
      </main>

      <FooterWordmark />
    </div>
  );
}
