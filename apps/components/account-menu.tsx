"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { ChevronDown, Loader2, LogOut, Settings2, UserRound } from "lucide-react";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { hasPermission, roleLabels, type Role } from "@/lib/rbac";

export type AccountUser = { email: string; name: string; role: Role };

export function initialsOf(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}

export function useLogout() {
  const router = useRouter();
  const [loggingOut, setLoggingOut] = useState(false);

  async function logout() {
    if (loggingOut) return;
    setLoggingOut(true);
    try {
      await fetch("/api/auth/logout", { method: "POST" });
    } catch {
      // Sesi tetap dihapus di server bila permintaan sampai; kegagalan jaringan
      // ditangani dengan mengarahkan ulang ke halaman masuk di bawah.
    } finally {
      // Rute bisa dipakai ulang setelah navigasi, jadi flag wajib direset di sini
      // agar tombol tidak tertinggal dalam keadaan memuat.
      setLoggingOut(false);
    }
    router.replace("/login");
    router.refresh();
  }

  return { logout, loggingOut };
}

export function AccountMenu({ user }: { user: AccountUser }) {
  const { logout, loggingOut } = useLogout();

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <button
            type="button"
            className="flex items-center gap-2.5 rounded-lg py-1 pr-1 pl-1 transition-colors outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring sm:pr-2"
            aria-label={`Menu akun ${user.name}`}
          />
        }
      >
        <Avatar className="size-8 border border-border">
          <AvatarFallback className="bg-secondary/25 text-[11px] font-semibold text-secondary-foreground">
            {initialsOf(user.name)}
          </AvatarFallback>
        </Avatar>
        <span className="hidden text-left leading-tight lg:block">
          <span className="block text-xs font-semibold">{user.name}</span>
          <span className="mt-1 block text-[10px] text-muted-foreground">
            {roleLabels[user.role]}
          </span>
        </span>
        <ChevronDown
          aria-hidden="true"
          className="hidden size-3.5 text-muted-foreground lg:block"
        />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-64">
        <div className="flex items-center gap-2 px-2 py-1.5 text-xs font-medium text-muted-foreground">
          <UserRound aria-hidden="true" className="size-3.5" />
          Akun
        </div>
        <div className="px-2 pb-2">
          <p className="truncate text-sm font-semibold text-foreground">{user.name}</p>
          <p className="truncate text-xs text-muted-foreground">{user.email}</p>
          <p className="mt-1.5 inline-flex rounded-full bg-secondary/25 px-2 py-0.5 text-[10px] font-medium text-secondary-foreground">
            {roleLabels[user.role]}
          </p>
        </div>
        <DropdownMenuSeparator />
        {hasPermission(user.role, "settings.manage") ? (
          <DropdownMenuItem
            className="cursor-pointer px-2 py-1.5"
            render={<Link href="/administration" />}
          >
            <Settings2 aria-hidden="true" />
            Pengaturan akun
          </DropdownMenuItem>
        ) : null}
        <DropdownMenuItem
          variant="destructive"
          className="cursor-pointer px-2 py-1.5"
          disabled={loggingOut}
          onClick={() => void logout()}
        >
          {loggingOut ? (
            <Loader2 aria-hidden="true" className="animate-spin" />
          ) : (
            <LogOut aria-hidden="true" />
          )}
          {loggingOut ? "Mengakhiri sesi..." : "Keluar"}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
