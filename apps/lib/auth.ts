import { cookies } from "next/headers";
import { demoUsers, hasPermission, type Permission } from "@/lib/rbac";
import { SESSION_COOKIE, signSession, verifySession, type SessionUser } from "@/lib/session";

const SESSION_TTL_SECONDS = 60 * 60 * 8;

function passwordFor(user: (typeof demoUsers)[number]) {
  return process.env[user.passwordEnv] ?? (process.env.NODE_ENV === "development" ? "pustakamaya-demo" : "");
}

export function authenticate(email: string, password: string): SessionUser | null {
  const user = demoUsers.find((candidate) => candidate.email === email.trim().toLowerCase());
  return user && password === passwordFor(user) ? { email: user.email, name: user.name, role: user.role } : null;
}

export async function createSession(user: SessionUser) {
  const store = await cookies();
  store.set(SESSION_COOKIE, await signSession(user), {
    httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production",
    maxAge: SESSION_TTL_SECONDS, path: "/",
  });
}

export async function clearSession() {
  (await cookies()).delete(SESSION_COOKIE);
}

export async function getSession(): Promise<SessionUser | null> {
  return verifySession((await cookies()).get(SESSION_COOKIE)?.value);
}

export async function requirePermission(permission: Permission) {
  const user = await getSession();
  if (!user || !hasPermission(user.role, permission)) return null;
  return user;
}
