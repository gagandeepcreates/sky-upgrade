export const SESSION_COOKIE_NAME = "sky_upgrade_session";
export const DEFAULT_OWNER_EMAIL = "solipuramgagandeep@mail.com";

export function getOwnerEmail(): string {
  return (process.env.APP_EMAIL || DEFAULT_OWNER_EMAIL).trim().toLowerCase();
}

export function safeEqual(a: string, b: string): boolean {
  const maxLen = Math.max(a.length, b.length);
  let mismatch = a.length ^ b.length;
  for (let i = 0; i < maxLen; i++) {
    mismatch |= (a.charCodeAt(i) || 0) ^ (b.charCodeAt(i) || 0);
  }
  return mismatch === 0;
}

function getSecret(): string {
  return process.env.SESSION_SECRET || "dev-only-change-me-in-production-32bytes";
}

function toBase64Url(bytes: Uint8Array): string {
  let binary = "";
  for (let i = 0; i < bytes.length; i++) binary += String.fromCharCode(bytes[i]);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function fromBase64Url(input: string): Uint8Array {
  const padded = input.replace(/-/g, "+").replace(/_/g, "/") + "===".slice((input.length + 3) % 4);
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return bytes;
}

async function hmacSign(data: string, secret: string): Promise<string> {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey(
    "raw",
    enc.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  const sig = await crypto.subtle.sign("HMAC", key, enc.encode(data));
  return toBase64Url(new Uint8Array(sig));
}

export async function createSessionToken(email: string, ttlDays = 30): Promise<string> {
  const payload = {
    e: email.trim().toLowerCase(),
    exp: Date.now() + ttlDays * 24 * 60 * 60 * 1000,
  };
  const encoded = toBase64Url(new TextEncoder().encode(JSON.stringify(payload)));
  const sig = await hmacSign(encoded, getSecret());
  return `${encoded}.${sig}`;
}

export async function verifySessionToken(token: string | undefined): Promise<boolean> {
  if (!token) return false;
  const parts = token.split(".");
  if (parts.length !== 2) return false;
  const [encoded, sig] = parts;
  try {
    const expected = await hmacSign(encoded, getSecret());
    if (!safeEqual(sig, expected)) return false;
    const payload = JSON.parse(new TextDecoder().decode(fromBase64Url(encoded))) as {
      e?: string;
      exp?: number;
    };
    const isOwner = typeof payload.e === "string" && safeEqual(payload.e, getOwnerEmail());
    return isOwner && typeof payload.exp === "number" && payload.exp > Date.now();
  } catch {
    return false;
  }
}

export function isAuthEnabled(): boolean {
  return process.env.AUTH_ENABLED === "true";
}
