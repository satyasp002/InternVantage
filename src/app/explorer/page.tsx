import { redirect } from "next/navigation";
import { getSessionFromCookies } from "@/lib/api-auth";
import { isGeminiLiveConfigured } from "@/lib/gemini";
import { getBenchmarkIntelligence, listStudentAuthRequests } from "@/lib/store";
import { TopNav } from "@/components/TopNav";
import { FooterWordmark } from "@/components/FooterWordmark";
import { ExplorerClient } from "@/components/ExplorerClient";

export const dynamic = "force-dynamic";

export default async function ExplorerPage({
  searchParams,
}: {
  searchParams: Promise<{ company?: string; role?: string; domain?: string }>;
}) {
  const user = await getSessionFromCookies();
  if (!user || user.status !== "approved") {
    redirect("/login");
  }

  const sp = await searchParams;
  const initialCompany = sp.company || "IBM";
  const initialRole = sp.role || "Product Management Intern - Software";
  const initialDomain = sp.domain || "All";

  const [initialBenchmarks, authRequests] = await Promise.all([
    getBenchmarkIntelligence({
      company: initialCompany,
      role: initialRole,
      domain_cluster: initialDomain,
    }),
    user.role === "admin" ? listStudentAuthRequests("pending") : Promise.resolve([]),
  ]);

  return (
    <div className="min-h-screen flex flex-col bg-canvas">
      <TopNav
        user={user}
        aiLive={isGeminiLiveConfigured()}
        pendingCount={authRequests.length}
      />
      <ExplorerClient
        initialData={initialBenchmarks}
        initialCompany={initialCompany}
        initialRole={initialRole}
        initialDomain={initialDomain}
      />
      <FooterWordmark />
    </div>
  );
}
