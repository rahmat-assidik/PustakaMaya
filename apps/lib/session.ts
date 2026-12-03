import { roleLabels, type Role } from "@/lib/rbac";

export const SESSION_COOKIE = "pustakamaya_session";

export type SessionUser = { email: string; name: string; role: Role };

const encoder = new TextEncoder();

function toBase64Url(bytes: Uint8Array) {
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function fromBase64Url(value: string) {
  const normalized = value.replace(/-/g, "+").replace(/_/g, "/");
  const padded = normalized.padEnd(Math.ceil(normalized.length / 4) * 4, "=");
  const binary = atob(padded);
  return Uint8Array.from(binary, (char) => char.charCodeAt(0));
}

function getSecret() {
  const secret = process.env.AUTH_SESSION_SECRET;
  if (secret) return secret;
  return process.env.NODE_ENV === "production" ? null : "pustakamaya-development-session-secret";
}

async function sign(payload: string) {
  const secret = getSecret();
  if (!secret) throw new Error("AUTH_SESSION_SECRET is required in production");
  const key = await crypto.subtle.importKey(
    "raw",
    encoder.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  return new Uint8Array(await crypto.subtle.sign("HMAC", key, encoder.encode(payload)));
}

export async function signSession(user: SessionUser) {
  const payload = toBase64Url(encoder.encode(JSON.stringify(user)));
  return `${payload}.${toBase64Url(await sign(payload))}`;
}

export async function verifySession(token: string | undefined | null): Promise<SessionUser | null> {
  if (!token) return null;
  const [payload, signature] = token.split(".");
  if (!payload || !signature) return null;
  try {
    const expected = await sign(payload);
    const actual = fromBase64Url(signature);
    if (expected.length !== actual.length) return null;
    let difference = 0;
    for (let index = 0; index < expected.length; index += 1) {
      difference |= expected[index] ^ actual[index];
    }
    if (difference !== 0) return null;
    const user = JSON.parse(new TextDecoder().decode(fromBase64Url(payload))) as SessionUser;
    return user?.email && user?.name && user?.role && roleLabels[user.role] ? user : null;
  } catch {
    return null;
  }
}
