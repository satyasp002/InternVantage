import { redirect } from "next/navigation";
import { getSessionFromCookies } from "@/lib/api-auth";
import { isGeminiLiveConfigured } from "@/lib/gemini";
import { getBenchmarkIntelligence, listStudentAuthRequests } from "@/lib/store";
import { TopNav } from "@/components/TopNav";
import { FooterWordmark } from "@/components/FooterWordmark";
import { CharterClient } from "@/components/CharterClient";

export const dynamic = "force-dynamic";

export default async function CharterPage({
  searchParams,
}: {
  searchParams: Promise<{ company?: string; role?: string }>;
}) {
  const user = await getSessionFromCookies();
  if (!user || user.status !== "approved") {
    redirect("/login");
  }

  const sp = await searchParams;
  const company = sp.company || "IBM";
  const role = sp.role || "Product Management Intern - Software";

  const [intel, authRequests] = await Promise.all([
    getBenchmarkIntelligence({}),
    user.role === "admin" ? listStudentAuthRequests("pending") : Promise.resolve([]),
  ]);

  return (
    <div className="min-h-screen flex flex-col bg-canvas">
      <TopNav
        user={user}
        aiLive={isGeminiLiveConfigured()}
        pendingCount={authRequests.length}
      />
      <CharterClient
        initialCompany={company}
        initialRole={role}
        tracks={intel.tracks}
      />
      <FooterWordmark />
    </div>
  );
}
