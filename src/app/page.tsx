import { redirect } from "next/navigation";
import { getSessionFromCookies } from "@/lib/api-auth";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const user = await getSessionFromCookies();
  if (!user || user.status !== "approved") {
    redirect("/login");
  }
  redirect(user.role === "admin" ? "/admin" : "/explorer");
}
