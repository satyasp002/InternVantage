import type { SessionUser } from "@/types";

export const SESSION_COOKIE_NAME = "iv_session";

const DEFAULT_SECRET = "internvantage-xim-2026-session-signing-key";

function getSigningSecret(): string {
  return (
    process.env.AUTH_SECRET ||
    process.env.GEMINI_API_KEY ||
    DEFAULT_SECRET
  );
}

function toBase64Url(bytes: Uint8Array): string {
  let binary = "";
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function fromBase64Url(str: string): Uint8Array {
  const padded = str.replace(/-/g, "+").replace(/_/g, "/") + "==".slice(0, (4 - (str.length % 4)) % 4);
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

async function importHmacKey(secret: string): Promise<CryptoKey> {
  const enc = new TextEncoder();
  return crypto.subtle.importKey(
    "raw",
    enc.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign", "verify"]
  );
}

export async function signSessionToken(user: SessionUser): Promise<string> {
  const payloadObj = {
    ...user,
    exp: Date.now() + 1000 * 60 * 60 * 24 * 7, // 7 days
  };
  const enc = new TextEncoder();
  const payloadB64 = toBase64Url(enc.encode(JSON.stringify(payloadObj)));
  const key = await importHmacKey(getSigningSecret());
  const sigBuf = await crypto.subtle.sign("HMAC", key, enc.encode(payloadB64));
  const sigB64 = toBase64Url(new Uint8Array(sigBuf));
  return `${payloadB64}.${sigB64}`;
}

export async function verifySessionToken(token: string | undefined | null): Promise<SessionUser | null> {
  if (!token || !token.includes(".")) return null;
  try {
    const [payloadB64, sigB64] = token.split(".");
    if (!payloadB64 || !sigB64) return null;

    const enc = new TextEncoder();
    const key = await importHmacKey(getSigningSecret());
    const sigBytes = fromBase64Url(sigB64);
    const valid = await crypto.subtle.verify(
      "HMAC",
      key,
      sigBytes.buffer as ArrayBuffer,
      enc.encode(payloadB64)
    );
    if (!valid) return null;

    const jsonStr = new TextDecoder().decode(fromBase64Url(payloadB64));
    const parsed = JSON.parse(jsonStr) as SessionUser & { exp?: number };
    if (!parsed.exp || parsed.exp < Date.now()) return null;
    if (!parsed.id || !parsed.email || !parsed.role || !parsed.status) return null;
    return {
      id: parsed.id,
      full_name: parsed.full_name,
      email: parsed.email,
      roll_no: parsed.roll_no ?? null,
      role: parsed.role,
      status: parsed.status,
    };
  } catch {
    return null;
  }
}

export function isStudentEmail(email: string): boolean {
  return email.trim().toLowerCase().endsWith("@stu.xim.edu.in");
}

export function isAdminEmail(email: string): boolean {
  return email.trim().toLowerCase().endsWith("@xim.edu.in");
}
