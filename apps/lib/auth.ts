import { cookies } from "next/headers";
import { scrypt as scryptCallback, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import { getPostgresPool } from "@/lib/db";
import { hasPermission, type Permission, type Role } from "@/lib/rbac";
import { SESSION_COOKIE, signSession, verifySession, type SessionUser } from "@/lib/session";

const SESSION_TTL_SECONDS = 60 * 60 * 8;

const scrypt = promisify(scryptCallback);

export async function authenticate(email: string, password: string): Promise<SessionUser | null> {
  const normalizedEmail = email.trim().toLowerCase();
  const result = await getPostgresPool().query<{ email: string; full_name: string; password_hash: string; role: string }>(
    `SELECT s.email, s.full_name, s.password_hash, r.code AS role
       FROM staff_users s
       JOIN staff_roles sr ON sr.staff_id = s.id
       JOIN roles r ON r.id = sr.role_id
      WHERE lower(s.email) = $1 AND s.status = 'active'
      ORDER BY r.code
      LIMIT 1`,
    [normalizedEmail],
  );
  const account = result.rows[0];
  if (!account || !(account.role in { administrator: 1, library_head: 1, circulation_officer: 1, cataloger: 1, acquisitions_officer: 1, auditor: 1, member: 1 })) return null;
  const [algorithm, salt, stored] = account.password_hash.split(":");
  if (algorithm !== "scrypt" || !salt || !stored || !/^[0-9a-f]{128}$/i.test(stored)) return null;
  try {
    const actual = (await scrypt(password, Buffer.from(salt, "hex"), 64)) as Buffer;
    const expected = Buffer.from(stored, "hex");
    if (!timingSafeEqual(actual, expected)) return null;
  } catch {
    return null;
  }
  return { email: account.email, name: account.full_name, role: account.role as Role };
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
