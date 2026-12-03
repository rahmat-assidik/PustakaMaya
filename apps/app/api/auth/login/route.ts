import { NextResponse } from "next/server";
import { authenticate, createSession } from "@/lib/auth";
import { consumeAttempt, isBlocked, loginKeys, resetAttempts } from "@/lib/rate-limit";

function clientIp(request: Request) {
  const forwarded = request.headers.get("x-forwarded-for");
  // Hop pertama adalah klien asli; sisanya proxy internal yang bisa dipalsukan.
  if (forwarded) return forwarded.split(",")[0]!.trim();
  return request.headers.get("x-real-ip") ?? "local";
}

function tooManyAttempts(retryAfterSeconds: number) {
  return NextResponse.json(
    { error: "Terlalu banyak percobaan masuk. Coba lagi beberapa saat lagi." },
    { status: 429, headers: { "Retry-After": String(retryAfterSeconds) } },
  );
}

export async function POST(request: Request) {
  const body = (await request.json().catch(() => null)) as { email?: string; password?: string } | null;
  const email = body?.email ?? "";
  const password = body?.password ?? "";
  if (!email || !password) return NextResponse.json({ error: "Email dan kata sandi wajib diisi." }, { status: 400 });

  const attempts = loginKeys(clientIp(request), email);
  for (const { key, options } of attempts) {
    const blocked = isBlocked(key, options);
    if (!blocked.allowed) return tooManyAttempts(blocked.retryAfterSeconds);
  }

  const user = await authenticate(email, password);
  if (!user) {
    // Hanya percobaan gagal yang dihitung agar pengguna sah tidak pernah kena batas.
    let retryAfterSeconds = 0;
    for (const { key, options } of attempts) {
      const result = consumeAttempt(key, options);
      if (!result.allowed) retryAfterSeconds = Math.max(retryAfterSeconds, result.retryAfterSeconds);
    }
    if (retryAfterSeconds > 0) return tooManyAttempts(retryAfterSeconds);
    return NextResponse.json({ error: "Email atau kata sandi tidak sesuai." }, { status: 401 });
  }

  for (const { key } of attempts) resetAttempts(key);
  await createSession(user);
  return NextResponse.json({ user });
}
