"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { LogOut, ShieldCheck, Sparkles } from "lucide-react";
import type { SessionUser } from "@/types";
import { useEffect, useState } from "react";
import { ensureClientSeedVersion } from "@/lib/client-cache";

interface TopNavProps {
  user: SessionUser;
  aiLive: boolean;
  pendingCount?: number;
}

export function TopNav({ user, aiLive, pendingCount = 0 }: TopNavProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [loggingOut, setLoggingOut] = useState(false);

  useEffect(() => {
    ensureClientSeedVersion();
  }, []);

  const navItems: { href: string; label: string; badge?: number }[] = [
    { href: "/explorer", label: "Explorer" },
    { href: "/charter", label: "Charter" },
    { href: "/skills", label: "Skills" },
  ];

  if (user.role === "senior" || user.role === "admin") {
    navItems.push({ href: "/contribute", label: "Contribute" });
  }
  if (user.role === "admin") {
    navItems.push({
      href: "/admin",
      label: "Admin",
      badge: pendingCount > 0 ? pendingCount : undefined,
    });
  }

  const handleSignOut = async () => {
    setLoggingOut(true);
    try {
      await fetch("/api/auth/logout", { method: "POST" });
      router.push("/login");
      router.refresh();
    } finally {
      setLoggingOut(false);
    }
  };

  const roleLabel =
    user.role === "admin"
      ? "ADMIN"
      : user.role === "senior"
      ? "2Y SENIOR"
      : "1Y INTERN";

  return (
    <header className="no-print sticky top-0 z-40 h-16 bg-canvas-dark border-b border-hairline-dark text-on-dark">
      <div className="max-w-7xl mx-auto h-full px-4 sm:px-6 flex items-center justify-between gap-4">
        {/* Left Wordmark */}
        <div className="flex items-center gap-3 shrink-0">
          <Link
            href={user.role === "admin" ? "/admin" : "/explorer"}
            className="inline-flex items-center rounded-sm bg-white/95 px-2.5 py-1 border border-white/15 hover:bg-white transition-colors"
          >
            <Image
              src="/logo.png"
              alt="InternVantage"
              width={162}
              height={54}
              className="h-9 w-auto"
              priority
            />
          </Link>
        </div>

        {/* Center Route Links with Framer Motion Sliding Underline */}
        <nav className="hidden md:flex items-center gap-1 h-full">
          {navItems.map((item) => {
            const active =
              pathname === item.href || pathname.startsWith(`${item.href}/`);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`relative h-full px-3.5 inline-flex items-center gap-1.5 font-mono text-[12px] uppercase tracking-[0.06em] transition-colors duration-150 ${
                  active ? "text-white" : "text-on-dark-muted hover:text-white"
                }`}
              >
                <span>{item.label}</span>
                {item.badge !== undefined && (
                  <span className="px-1.5 py-0.5 rounded-sm bg-accent-orange text-white text-[10px] leading-none">
                    {item.badge}
                  </span>
                )}
                {active && (
                  <motion.span
                    layoutId="top-nav-active-underline"
                    transition={{ type: "spring", stiffness: 420, damping: 32 }}
                    className="absolute bottom-0 left-2 right-2 h-[2px] bg-accent-mint"
                  />
                )}
              </Link>
            );
          })}
        </nav>

        {/* Right Controls: AI Mode Pill + Role + Sign Out */}
        <div className="flex items-center gap-2.5 shrink-0">
          <div
            className={`hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-sm border font-mono text-[11px] uppercase tracking-[0.05em] ${
              aiLive
                ? "border-accent-mint/30 bg-surface-dark-soft text-accent-mint"
                : "border-hairline-dark bg-surface-dark-soft text-accent-periwinkle"
            }`}
            title={
              aiLive
                ? "Connected to Google Gemini (gemini-2.5-flash)"
                : "Using deterministic Local Fallback Mode"
            }
          >
            <Sparkles className="w-3 h-3" />
            <span>{aiLive ? "LIVE GEMINI AI" : "LOCAL FALLBACK MODE"}</span>
          </div>

          <div className="hidden lg:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-sm border border-hairline-dark bg-surface-dark-soft font-mono text-[11px] uppercase tracking-[0.05em] text-on-dark-muted">
            <ShieldCheck className="w-3 h-3 text-accent-mint" />
            <span>{roleLabel}</span>
          </div>

          <motion.button
            whileTap={{ scale: 0.97 }}
            onClick={handleSignOut}
            disabled={loggingOut}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-sm border border-hairline-dark bg-surface-dark-soft hover:bg-surface-dark-hover text-white font-mono text-[11px] uppercase tracking-[0.06em] transition-colors duration-150 cursor-pointer"
          >
            <LogOut className="w-3 h-3" />
            <span>{loggingOut ? "..." : "SIGN OUT"}</span>
          </motion.button>
        </div>
      </div>

      {/* Mobile Nav Strip */}
      <div className="md:hidden bg-canvas-dark border-b border-hairline-dark px-3 py-1.5 flex items-center gap-2 overflow-x-auto">
        {navItems.map((item) => {
          const active = pathname === item.href;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`px-2.5 py-1 rounded-sm font-mono text-[11px] uppercase tracking-[0.05em] whitespace-nowrap ${
                active
                  ? "bg-white text-black"
                  : "text-on-dark-muted border border-hairline-dark"
              }`}
            >
              {item.label}
              {item.badge !== undefined ? ` (${item.badge})` : ""}
            </Link>
          );
        })}
      </div>
    </header>
  );
}
