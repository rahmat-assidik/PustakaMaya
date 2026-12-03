import { NextResponse } from "next/server";
import { authenticate, createSession } from "@/lib/auth";

export async function POST(request: Request) {
  const body = (await request.json().catch(() => null)) as { email?: string; password?: string } | null;
  const email = body?.email ?? "";
  const password = body?.password ?? "";
  if (!email || !password) return NextResponse.json({ error: "Email dan kata sandi wajib diisi." }, { status: 400 });
  const user = authenticate(email, password);
  if (!user) return NextResponse.json({ error: "Email atau kata sandi tidak sesuai." }, { status: 401 });
  await createSession(user);
  return NextResponse.json({ user });
}
