import { NextResponse } from "next/server";
import { getSessionFromCookies } from "@/lib/api-auth";
import { isGeminiLiveConfigured } from "@/lib/gemini";
import { isSupabaseConfigured } from "@/lib/store";

export async function GET() {
  const user = await getSessionFromCookies();
  return NextResponse.json({
    user,
    ai_live: isGeminiLiveConfigured(),
    supabase_configured: isSupabaseConfigured(),
  });
}
