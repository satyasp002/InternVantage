import { redirect } from "next/navigation";
import { getSessionFromCookies } from "@/lib/api-auth";
import { isGeminiLiveConfigured } from "@/lib/gemini";
import { listPublicOutcomes, listStudentAuthRequests } from "@/lib/store";
import { TopNav } from "@/components/TopNav";
import { FooterWordmark } from "@/components/FooterWordmark";
import { AdminClient } from "@/components/AdminClient";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const user = await getSessionFromCookies();
  if (!user || user.status !== "approved") {
    redirect("/login");
  }
  if (user.role !== "admin") {
    redirect("/explorer");
  }

  const [requests, outcomes] = await Promise.all([
    listStudentAuthRequests("all"),
    listPublicOutcomes({ includeHidden: true }),
  ]);

  const pendingCount = requests.filter((r) => r.status === "pending").length;

  return (
    <div className="min-h-screen flex flex-col bg-canvas">
      <TopNav
        user={user}
        aiLive={isGeminiLiveConfigured()}
        pendingCount={pendingCount}
      />
      <AdminClient initialRequests={requests} initialOutcomes={outcomes} />
      <FooterWordmark />
    </div>
  );
}
