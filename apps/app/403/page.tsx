import Link from "next/link";
import { ShieldAlert } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function ForbiddenPage() {
  return <main className="flex min-h-dvh items-center justify-center bg-background px-6"><div className="max-w-md text-center"><span className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-destructive/10 text-destructive"><ShieldAlert className="size-7" /></span><h1 className="mt-6 text-2xl font-semibold">Akses tidak tersedia</h1><p className="mt-2 text-sm leading-6 text-muted-foreground">Peran Anda tidak memiliki izin untuk membuka halaman ini. Hubungi administrator jika akses perlu ditinjau.</p><Button nativeButton={false} render={<Link href="/" />} className="mt-6">Kembali ke dashboard</Button></div></main>;
}
