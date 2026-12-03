"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import {
  BookOpen,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  ShieldCheck,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { roleLabels, demoUsers, canAccessPath } from "@/lib/rbac";

function waitLabel(retryAfterSeconds: number) {
  if (!Number.isFinite(retryAfterSeconds) || retryAfterSeconds <= 0) return "beberapa saat";
  const minutes = Math.ceil(retryAfterSeconds / 60);
  if (minutes <= 1) return "kurang dari 1 menit";
  return `${minutes} menit`;
}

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
    if (!email || !password) {
      setError("Email dan kata sandi wajib diisi.");
      return;
    }
    setLoading(true);
    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const result = await response.json();
      if (!response.ok) {
        const retryAfter = Number(response.headers.get("Retry-After"));
        setError(
          response.status === 429
            ? `Terlalu banyak percobaan masuk. Coba lagi dalam ${waitLabel(retryAfter)}.`
            : (result.error ?? "Masuk gagal. Silakan coba lagi."),
        );
        return;
      }
      const fallback = result.user.role === "member" ? "/portal" : "/";
      const next = new URLSearchParams(window.location.search).get("next");
      const isSafe =
        next && next.startsWith("/") && !next.startsWith("//") && canAccessPath(result.user.role, next);
      // Halaman masuk dipakai ulang setelah logout, jadi kredensial tidak boleh
      // tertinggal di formulir.
      setEmail("");
      setPassword("");
      router.push(isSafe ? next : fallback);
      router.refresh();
    } catch {
      setError("Tidak dapat menghubungi server. Periksa koneksi Anda.");
    } finally {
      // Halaman masuk dipakai ulang setelah logout, jadi status memuat harus
      // selalu dikembalikan agar formulir tidak terkunci.
      setLoading(false);
    }
  }

  return (
    <main className="min-h-dvh bg-background text-foreground">
      <div className="grid min-h-dvh lg:grid-cols-[minmax(0,1.05fr)_minmax(460px,0.95fr)]">
        <section className="relative hidden overflow-hidden bg-sidebar px-10 py-10 text-sidebar-foreground lg:flex lg:flex-col lg:justify-between xl:px-16">
          <div
            aria-hidden="true"
            className="absolute -right-28 -bottom-36 size-[460px] rounded-full border-[60px] border-sidebar-primary/20"
          />
          <div
            aria-hidden="true"
            className="absolute -top-24 -left-20 size-[280px] rounded-full bg-sidebar-primary/10 blur-3xl"
          />

          <div className="relative z-10 flex items-center gap-3">
            <span className="flex size-10 items-center justify-center rounded-xl bg-sidebar-primary text-sidebar-primary-foreground shadow-sm shadow-sidebar-primary/20">
              <BookOpen aria-hidden="true" className="size-5" strokeWidth={2.2} />
            </span>
            <span className="text-lg font-semibold tracking-tight">
              Pustaka<span className="text-sidebar-primary">Maya</span>
            </span>
          </div>

          <div className="relative z-10 max-w-xl pb-8">
            <p className="mb-5 text-xs font-semibold tracking-[0.18em] text-sidebar-primary uppercase">
              Library operations workspace
            </p>
            <h1 className="max-w-lg text-4xl leading-tight font-semibold tracking-tight xl:text-5xl">
              Kelola perpustakaan dengan akses yang tepat.
            </h1>
            <p className="mt-6 max-w-md text-base leading-7 text-sidebar-foreground/75">
              Satu ruang kerja untuk katalog, sirkulasi, anggota, pengadaan, dan
              laporan yang dapat diaudit.
            </p>
            <div className="mt-10 grid max-w-lg gap-3 sm:grid-cols-3">
              {[
                {
                  icon: ShieldCheck,
                  title: "RBAC jelas",
                  detail: "Akses sesuai peran",
                },
                { icon: KeyRound, title: "Aman", detail: "Sesi terlindungi" },
                { icon: BookOpen, title: "Terpadu", detail: "Semua modul" },
              ].map(({ icon: Icon, title, detail }) => (
                <div
                  key={title}
                  className="rounded-xl border border-sidebar-border bg-sidebar-accent/60 p-4"
                >
                  <Icon
                    aria-hidden="true"
                    className="mb-3 size-5 text-sidebar-primary"
                  />
                  <p className="text-sm font-medium">{title}</p>
                  <p className="mt-1 text-xs leading-5 text-sidebar-foreground/70">
                    {detail}
                  </p>
                </div>
              ))}
            </div>
          </div>

          <p className="relative z-10 text-xs text-sidebar-foreground/55">
            PustakaMaya · Sistem administrasi perpustakaan
          </p>
        </section>

        <section className="flex items-center justify-center px-5 py-10 sm:px-8">
          <div className="w-full max-w-[420px]">
            <div className="mb-8 flex items-center gap-3 lg:hidden">
              <span className="flex size-10 items-center justify-center rounded-xl bg-primary text-primary-foreground">
                <BookOpen
                  aria-hidden="true"
                  className="size-5"
                  strokeWidth={2.2}
                />
              </span>
              <span className="text-lg font-semibold tracking-tight">
                Pustaka<span className="text-primary">Maya</span>
              </span>
            </div>

            <div className="mb-8">
              <p className="mb-3 flex items-center gap-2 text-xs font-semibold tracking-[0.16em] text-primary uppercase">
                <span
                  aria-hidden="true"
                  className="inline-block size-1.5 rounded-full bg-accent"
                />
                Selamat datang kembali
              </p>
              <h2 className="text-3xl font-semibold tracking-tight">
                Masuk ke workspace
              </h2>
              <p className="mt-2 text-sm leading-6 text-muted-foreground">
                Gunakan akun yang diberikan administrator perpustakaan.
              </p>
            </div>

            <form
              onSubmit={handleSubmit}
              noValidate
              className="space-y-5"
              aria-describedby={error ? "login-error" : undefined}
            >
              {error ? (
                <div
                  id="login-error"
                  role="alert"
                  className="rounded-lg border border-destructive/40 bg-destructive/10 px-3 py-2.5 text-sm text-foreground"
                >
                  {error}
                </div>
              ) : null}

              <div className="space-y-2">
                <label htmlFor="email" className="text-sm font-medium">
                  Email kerja
                </label>
                <Input
                  id="email"
                  type="email"
                  autoComplete="username"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  placeholder="nama@pustakamaya.id"
                  className="h-11 bg-card"
                />
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label htmlFor="password" className="text-sm font-medium">
                    Kata sandi
                  </label>
                  <button
                    type="button"
                    className="rounded text-xs font-medium text-primary hover:underline focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                    onClick={() =>
                      setError(
                        "Silakan hubungi administrator untuk memulihkan akses.",
                      )
                    }
                  >
                    Lupa kata sandi?
                  </button>
                </div>
                <div className="relative">
                  <Input
                    id="password"
                    type={showPassword ? "text" : "password"}
                    autoComplete="current-password"
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    placeholder="Masukkan kata sandi"
                    className="h-11 bg-card pr-11"
                  />
                  <button
                    type="button"
                    aria-label={
                      showPassword
                        ? "Sembunyikan kata sandi"
                        : "Tampilkan kata sandi"
                    }
                    onClick={() => setShowPassword((value) => !value)}
                    className="absolute top-1/2 right-2 flex size-8 -translate-y-1/2 items-center justify-center rounded-md text-muted-foreground hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                  >
                    {showPassword ? (
                      <EyeOff aria-hidden="true" className="size-4" />
                    ) : (
                      <Eye aria-hidden="true" className="size-4" />
                    )}
                  </button>
                </div>
              </div>

              <Button type="submit" disabled={loading} className="h-11 w-full">
                {loading ? (
                  <>
                    <Loader2
                      aria-hidden="true"
                      className="size-4 animate-spin"
                    />
                    Memverifikasi...
                  </>
                ) : (
                  "Masuk ke workspace"
                )}
              </Button>
            </form>

            <div className="mt-8 rounded-xl bg-card p-4 ring-1 ring-foreground/10">
              <p className="text-xs font-semibold">Akun demo (development)</p>
              <div className="mt-3 space-y-1">
                {demoUsers.slice(0, 3).map((user) => (
                  <button
                    key={user.email}
                    type="button"
                    onClick={() => {
                      setEmail(user.email);
                      setPassword("pustakamaya-demo");
                    }}
                    className="flex w-full items-center justify-between rounded-md px-2 py-1.5 text-left text-xs hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                  >
                    <span className="truncate text-muted-foreground">
                      {user.email}
                    </span>
                    <span className="ml-2 shrink-0 text-muted-foreground/80">
                      {roleLabels[user.role]}
                    </span>
                  </button>
                ))}
              </div>
            </div>

            <p className="mt-6 text-center text-xs leading-5 text-muted-foreground">
              Akses diberikan berdasarkan peran dan izin. Aktivitas sensitif
              tercatat dalam audit log.
            </p>
          </div>
        </section>
      </div>
    </main>
  );
}
