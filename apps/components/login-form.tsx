"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { BookOpen, Eye, EyeOff, KeyRound, Loader2, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { roleLabels, demoUsers } from "@/lib/rbac";

export function LoginForm() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    if (!email || !password) { setError("Email dan kata sandi wajib diisi."); return; }
    setLoading(true);
    const response = await fetch("/api/auth/login", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email, password }) });
    const result = await response.json();
    if (!response.ok) { setError(result.error ?? "Masuk gagal. Silakan coba lagi."); setLoading(false); return; }
    router.push(result.user.role === "member" ? "/portal" : "/");
    router.refresh();
  }

  return (
    <main className="min-h-dvh bg-[#f8fafc] text-[#0f172a]">
      <div className="grid min-h-dvh lg:grid-cols-[minmax(0,1.05fr)_minmax(460px,0.95fr)]">
        <section className="relative hidden overflow-hidden bg-[#0f172a] px-10 py-10 text-white lg:flex lg:flex-col lg:justify-between xl:px-16">
          <div className="absolute -right-28 -bottom-36 size-[460px] rounded-full border-[60px] border-sky-700/20" aria-hidden="true" />
          <div className="relative z-10 flex items-center gap-3"><span className="flex size-10 items-center justify-center rounded-xl bg-[#0369a1]"><BookOpen className="size-5" /></span><span className="text-lg font-semibold">Pustaka<span className="text-sky-400">Maya</span></span></div>
          <div className="relative z-10 max-w-xl pb-8"><p className="mb-5 text-xs font-semibold tracking-[0.18em] text-sky-300 uppercase">Library operations workspace</p><h1 className="max-w-lg text-4xl leading-tight font-semibold tracking-tight xl:text-5xl">Kelola perpustakaan dengan akses yang tepat.</h1><p className="mt-6 max-w-md text-base leading-7 text-slate-300">Satu ruang kerja untuk katalog, sirkulasi, anggota, pengadaan, dan laporan yang dapat diaudit.</p><div className="mt-10 grid max-w-lg gap-3 sm:grid-cols-3"><div className="rounded-xl border border-white/10 bg-white/5 p-4"><ShieldCheck className="mb-3 size-5 text-sky-300" /><p className="text-sm font-medium">RBAC jelas</p><p className="mt-1 text-xs leading-5 text-slate-400">Akses sesuai peran</p></div><div className="rounded-xl border border-white/10 bg-white/5 p-4"><KeyRound className="mb-3 size-5 text-sky-300" /><p className="text-sm font-medium">Aman</p><p className="mt-1 text-xs leading-5 text-slate-400">Sesi terlindungi</p></div><div className="rounded-xl border border-white/10 bg-white/5 p-4"><BookOpen className="mb-3 size-5 text-sky-300" /><p className="text-sm font-medium">Terpadu</p><p className="mt-1 text-xs leading-5 text-slate-400">Semua modul</p></div></div></div>
          <p className="relative z-10 text-xs text-slate-500">PustakaMaya · Sistem administrasi perpustakaan</p>
        </section>
        <section className="flex items-center justify-center px-5 py-10 sm:px-8"><div className="w-full max-w-[420px]">
          <div className="mb-8 flex items-center gap-3 lg:hidden"><span className="flex size-10 items-center justify-center rounded-xl bg-[#0f172a] text-white"><BookOpen className="size-5" /></span><span className="text-lg font-semibold">Pustaka<span className="text-[#0369a1]">Maya</span></span></div>
          <div className="mb-8"><p className="mb-3 text-xs font-semibold tracking-[0.16em] text-[#0369a1] uppercase">Selamat datang kembali</p><h2 className="text-3xl font-semibold tracking-tight">Masuk ke workspace</h2><p className="mt-2 text-sm leading-6 text-slate-500">Gunakan akun yang diberikan administrator perpustakaan.</p></div>
          <form onSubmit={handleSubmit} noValidate className="space-y-5" aria-describedby={error ? "login-error" : undefined}>
            {error ? <div id="login-error" role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3 py-2.5 text-sm text-red-700">{error}</div> : null}
            <div className="space-y-2"><label htmlFor="email" className="text-sm font-medium">Email kerja</label><Input id="email" type="email" autoComplete="username" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="nama@pustakamaya.id" className="h-11 bg-white" /></div>
            <div className="space-y-2"><div className="flex items-center justify-between"><label htmlFor="password" className="text-sm font-medium">Kata sandi</label><button type="button" className="text-xs font-medium text-[#0369a1] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0369a1]" onClick={() => setError("Silakan hubungi administrator untuk memulihkan akses.")}>Lupa kata sandi?</button></div><div className="relative"><Input id="password" type={showPassword ? "text" : "password"} autoComplete="current-password" value={password} onChange={(event) => setPassword(event.target.value)} placeholder="Masukkan kata sandi" className="h-11 bg-white pr-11" /><button type="button" aria-label={showPassword ? "Sembunyikan kata sandi" : "Tampilkan kata sandi"} onClick={() => setShowPassword((value) => !value)} className="absolute top-1/2 right-2 flex size-8 -translate-y-1/2 items-center justify-center rounded-md text-slate-500 hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0369a1]">{showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}</button></div></div>
            <Button type="submit" disabled={loading} className="h-11 w-full bg-[#0369a1] text-white hover:bg-[#075985]">{loading ? <><Loader2 className="size-4 animate-spin" />Memverifikasi...</> : "Masuk ke workspace"}</Button>
          </form>
          <div className="mt-8 rounded-xl border border-slate-200 bg-white p-4"><p className="text-xs font-semibold text-slate-700">Akun demo (development)</p><div className="mt-3 space-y-2">{demoUsers.slice(0, 3).map((user) => <button key={user.email} type="button" onClick={() => { setEmail(user.email); setPassword("pustakamaya-demo"); }} className="flex w-full items-center justify-between rounded-lg px-2 py-1.5 text-left text-xs hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0369a1]"><span className="truncate text-slate-600">{user.email}</span><span className="ml-2 shrink-0 text-slate-400">{roleLabels[user.role]}</span></button>)}</div></div>
          <p className="mt-6 text-center text-xs leading-5 text-slate-500">Akses diberikan berdasarkan peran dan izin. Aktivitas sensitif tercatat dalam audit log.</p>
        </div></section>
      </div>
    </main>
  );
}
