import { getSessionFromCookies } from "@/lib/api-auth";
import { isGeminiLiveConfigured } from "@/lib/gemini";
import { getBenchmarkIntelligence, listStudentAuthRequests } from "@/lib/store";
import { TopNav } from "@/components/TopNav";
import { FooterWordmark } from "@/components/FooterWordmark";
import { ContributeClient } from "@/components/ContributeClient";
import { redirect } from "next/navigation";
import Link from "next/link";
import { ShieldAlert } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function ContributePage() {
  const user = await getSessionFromCookies();
  if (!user || user.status !== "approved") {
    redirect("/login");
  }

  const [intel, pendingRequests] = await Promise.all([
    getBenchmarkIntelligence({}),
    user.role === "admin" ? listStudentAuthRequests("pending") : Promise.resolve([]),
  ]);

  if (user.role === "first_year") {
    return (
      <div className="min-h-screen flex flex-col bg-canvas">
        <TopNav
          user={user}
          aiLive={isGeminiLiveConfigured()}
          pendingCount={pendingRequests.length}
        />
        <main className="flex-1 flex items-center justify-center p-6">
          <div className="max-w-lg w-full p-8 rounded-sm border border-semantic-error/30 bg-semantic-error-bg text-center">
            <ShieldAlert className="w-8 h-8 text-semantic-error mx-auto mb-3" />
            <div className="mono-eyebrow text-semantic-error">
              RBAC ACCESS RESTRICTED · SECOND-YEAR SENIORS ONLY
            </div>
            <h1 className="mt-2 text-[22px] font-medium text-ink">
              Senior Outcome Intake is gated to Second-Year Seniors
            </h1>
            <p className="mt-2 text-[14px] text-body">
              First-Year Interns have read access to benchmarks, RAG Q&amp;A, Charters, and Day-1 Skills.
            </p>
            <Link
              href="/explorer"
              className="mt-5 inline-block px-5 py-2.5 rounded-sm bg-primary text-on-primary mono-btn"
            >
              RETURN TO EXPLORER
            </Link>
          </div>
        </main>
        <FooterWordmark />
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-canvas">
      <TopNav
        user={user}
        aiLive={isGeminiLiveConfigured()}
        pendingCount={pendingRequests.length}
      />
      <ContributeClient
        companies={intel.companies}
        roles={intel.roles}
        domains={intel.domains}
      />
      <FooterWordmark />
    </div>
  );
}
