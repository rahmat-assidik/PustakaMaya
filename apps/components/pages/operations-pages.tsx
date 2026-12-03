"use client";

import { useEffect, useMemo, useState } from "react";
import {
  ArrowDownToLine,
  ArrowRight,
  BookCopy,
  Barcode,
  BookOpenCheck,
  CircleCheck,
  CircleHelp,
  Clock3,
  Plus,
  Search,
  ShieldAlert,
  UsersRound,
} from "lucide-react";
import { DataTable, type DataRow, type TableColumn } from "@/components/data-table";
import { bibliographyData } from "@/lib/library-data";

import { MetricCard } from "@/components/metric-card";
import { PageHeader } from "@/components/page-header";
import { StatusBadge } from "@/components/status-badge";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";


const memberColumns: TableColumn[] = [
  { key: "nomor", label: "Nomor anggota" },
  { key: "nama", label: "Nama" },
  { key: "kategori", label: "Jenis anggota", muted: true },
  { key: "cabang", label: "Cabang", muted: true },
  { key: "pinjaman", label: "Pinjaman" },
  { key: "saldo", label: "Saldo denda" },
  { key: "status", label: "Status", status: true },
];

const bibliographyColumns: TableColumn[] = [
  { key: "judul", label: "Judul" },
  { key: "pengarang", label: "Pengarang", muted: true },
  { key: "kategori", label: "Kategori", muted: true },
  { key: "tahun", label: "Tahun" },
  { key: "eksemplar", label: "Eksemplar" },
  { key: "tersedia", label: "Tersedia" },
  { key: "status", label: "Status", status: true },
];

const copyColumns: TableColumn[] = [
  { key: "barcode", label: "Barcode" },
  { key: "judul", label: "Judul" },
  { key: "lokasi", label: "Lokasi rak", muted: true },
  { key: "cabang", label: "Cabang", muted: true },
  { key: "kondisi", label: "Kondisi", muted: true },
  { key: "status", label: "Status", status: true },
];

const loanColumns: TableColumn[] = [
  { key: "transaksi", label: "Transaksi" },
  { key: "anggota", label: "Anggota", muted: true },
  { key: "judul", label: "Judul" },
  { key: "dipinjam", label: "Tanggal pinjam", muted: true },
  { key: "jatuhTempo", label: "Jatuh tempo" },
  { key: "status", label: "Status", status: true },
];

const reservationColumns: TableColumn[] = [
  { key: "antrean", label: "Nomor antrean" },
  { key: "anggota", label: "Anggota" },
  { key: "judul", label: "Judul" },
  { key: "dibuat", label: "Tanggal reservasi", muted: true },
  { key: "berlaku", label: "Batas ambil" },
  { key: "status", label: "Status", status: true },
];

const paymentColumns: TableColumn[] = [
  { key: "referensi", label: "Referensi" },
  { key: "anggota", label: "Anggota" },
  { key: "transaksi", label: "Jenis transaksi", muted: true },
  { key: "nominal", label: "Nominal" },
  { key: "tanggal", label: "Tanggal", muted: true },
  { key: "status", label: "Status", status: true },
];

function BackendNeeded({ children = "Backendkoneksi diperlukan sebelum data atau transaksi dapat ditampilkan." }: { children?: React.ReactNode }) {
  return <div className="rounded-lg border border-dashed border-border px-4 py-6 text-center text-sm text-muted-foreground">{children}</div>;
}

function WorkflowInput({
  label,
  value,
  onChange,
  placeholder,
  icon,
  inputMode,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
  icon?: React.ReactNode;
  inputMode?: "text" | "search" | "numeric";
}) {
  return (
    <label className="block space-y-1.5">
      <span className="text-xs font-medium text-foreground">{label}</span>
      <span className="relative block">
        {icon ? (
          <span className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-muted-foreground">
            {icon}
          </span>
        ) : null}
        <Input
          value={value}
          onChange={(event) => onChange(event.target.value)}
          placeholder={placeholder}
          inputMode={inputMode}
          className={icon ? "h-10 pl-9" : "h-10"}
        />
      </span>
    </label>
  );
}

export function CirculationPage() {
  const [memberNumber, setMemberNumber] = useState("");
  const [barcode, setBarcode] = useState("");
  const [returnCode, setReturnCode] = useState("");
  const unavailable = (event: React.FormEvent<HTMLFormElement>) => event.preventDefault();

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Sirkulasi"
        title="Kelola sirkulasi"
        description="Peminjaman, pengembalian, perpanjangan, reservasi, dan pembayaran dalam satu alur kerja."
        action={
          <>
            <Button variant="outline" className="h-9 gap-2" disabled>
              <ArrowDownToLine aria-hidden="true" className="size-4" />
              Ekspor
            </Button>
            <Button className="h-9 gap-2" disabled>
              <Plus aria-hidden="true" className="size-4" />
              Transaksi baru
            </Button>
          </>
        }
      />

      <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <MetricCard label="Pinjaman aktif" value="—" detail="Belum terhubung" icon={BookOpenCheck} tint="blue" />
        <MetricCard label="Jatuh tempo hari ini" value="—" detail="Belum terhubung" icon={Clock3} tint="orange" />
        <MetricCard label="Terlambat" value="—" detail="Belum terhubung" icon={ShieldAlert} tint="orange" />
        <MetricCard label="Reservasi menunggu" value="—" detail="Belum terhubung" icon={UsersRound} tint="green" />
      </section>

      <Tabs defaultValue="checkout" className="space-y-5">
        <div className="overflow-x-auto border-b border-border/70">
          <TabsList variant="line" className="min-w-max">
            <TabsTrigger value="checkout">Peminjaman</TabsTrigger>
            <TabsTrigger value="return">Pengembalian</TabsTrigger>
            <TabsTrigger value="loans">Pinjaman berjalan</TabsTrigger>
            <TabsTrigger value="reservations">Reservasi</TabsTrigger>
            <TabsTrigger value="payments">Denda & pembayaran</TabsTrigger>
          </TabsList>
        </div>

        <TabsContent value="checkout" className="mt-0">
          <div className="grid gap-4 xl:grid-cols-[minmax(0,1.4fr)_minmax(300px,0.75fr)]">
            <Card id="checkout-form" className="gap-0 border-border/80 shadow-none">
              <CardHeader className="border-b border-border/70 px-5 py-4">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <CardTitle className="text-base">Peminjaman baru</CardTitle>
                    <p className="mt-1 text-xs text-muted-foreground">Identifikasi anggota, lalu pindai barcode eksemplar.</p>
                  </div>
                  <Badge variant="outline" className="rounded-full">Masa pinjam 14 hari</Badge>
                </div>
              </CardHeader>
              <CardContent className="p-5">
                <form onSubmit={unavailable} className="space-y-4">
                  <div className="grid gap-4 sm:grid-cols-2">
                    <WorkflowInput
                      label="Nomor anggota"
                      value={memberNumber}
                      onChange={setMemberNumber}
                      placeholder="Contoh: PM-240981"
                      icon={<UsersRound aria-hidden="true" className="size-4" />}
                    />
                    <WorkflowInput
                      label="Barcode eksemplar"
                      value={barcode}
                      onChange={setBarcode}
                      placeholder="Pindai atau ketik barcode"
                      icon={<Barcode aria-hidden="true" className="size-4" />}
                    />
                  </div>
                  <div className="rounded-xl border border-border/70 bg-muted/35 p-4">
                    <div className="flex items-start gap-3">
                      <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-background text-primary">
                        <ShieldAlert aria-hidden="true" className="size-4" />
                      </span>
                      <div className="min-w-0">
                        <p className="text-sm font-medium">Pemeriksaan kelayakan otomatis</p>
                        <p className="mt-1 text-xs leading-5 text-muted-foreground">
                          Status anggota, masa berlaku, jumlah pinjaman, tunggakan, ketersediaan eksemplar, dan antrean reservasi perlu divalidasi sebelum transaksi disimpan.
                        </p>
                      </div>
                    </div>
                  </div>
                  <BackendNeeded />
                  <div className="flex flex-col-reverse gap-2 border-t border-border/70 pt-4 sm:flex-row sm:items-center sm:justify-between">
                    <p className="text-[11px] text-muted-foreground">Jatuh tempo dihitung dari kebijakan anggota dan koleksi.</p>
                    <Button type="button" disabled className="h-10 gap-2">
                      <CircleCheck aria-hidden="true" className="size-4" />
                      Backend diperlukan
                    </Button>
                  </div>
                </form>
              </CardContent>
            </Card>

            <Card className="gap-0 border-border/80 shadow-none">
              <CardHeader className="px-5 pt-5 pb-3">
                <CardTitle className="text-base">Panduan petugas</CardTitle>
                <p className="text-xs text-muted-foreground">Urutan aman sebelum menyelesaikan pinjaman</p>
              </CardHeader>
              <CardContent className="space-y-4 px-5 pb-5">
                {[
                  ["01", "Validasi anggota", "Pastikan status aktif dan tidak melewati batas pinjaman."],
                  ["02", "Pindai eksemplar", "Pastikan barcode cocok dan status koleksi tersedia."],
                  ["03", "Konfirmasi transaksi", "Periksa tanggal jatuh tempo dan bukti transaksi."],
                ].map(([number, title, description]) => (
                  <div key={number} className="flex gap-3">
                    <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-primary/8 text-[10px] font-semibold text-primary">
                      {number}
                    </span>
                    <div>
                      <p className="text-sm font-medium">{title}</p>
                      <p className="mt-1 text-xs leading-5 text-muted-foreground">{description}</p>
                    </div>
                  </div>
                ))}
                <div className="rounded-lg border border-accent/30 bg-accent/10 p-3">
                  <p className="text-xs font-semibold text-accent-foreground">Transaksi tidak boleh ganda</p>
                  <p className="mt-1 text-xs leading-5 text-foreground/80">
                    Produksi memerlukan pemeriksaan stok secara atomik di server.
                  </p>
                </div>
              </CardContent>
            </Card>
          </div>

          <Card className="mt-4 gap-0 overflow-hidden border-border/80 shadow-none">
            <CardHeader className="px-5 pt-5 pb-3">
              <CardTitle className="text-base">Aktivitas sirkulasi terbaru</CardTitle>
              <p className="mt-1 text-xs text-muted-foreground">Pinjaman dan pengembalian yang tercatat</p>
            </CardHeader>
            <CardContent className="p-0">
              <BackendNeeded />
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="return" className="mt-0">
          <div className="grid gap-4 xl:grid-cols-[minmax(0,1.15fr)_minmax(320px,0.85fr)]">
            <Card className="gap-0 border-border/80 shadow-none">
              <CardHeader className="border-b border-border/70 px-5 py-4">
                <CardTitle className="text-base">Pengembalian eksemplar</CardTitle>
                <p className="mt-1 text-xs text-muted-foreground">Pindai barcode untuk melihat ringkasan pinjaman dan kondisi.</p>
              </CardHeader>
              <CardContent className="p-5">
                <form onSubmit={unavailable} className="space-y-4">
                  <WorkflowInput
                    label="Barcode eksemplar"
                    value={returnCode}
                    onChange={setReturnCode}
                    placeholder="Contoh: BK-0001843"
                    icon={<Barcode aria-hidden="true" className="size-4" />}
                  />
                  <BackendNeeded />
                  <div className="flex justify-end border-t border-border/70 pt-4">
                    <Button type="button" disabled className="h-10 gap-2">
                      <Search aria-hidden="true" className="size-4" />
                      Backend diperlukan
                    </Button>
                  </div>
                </form>
              </CardContent>
            </Card>
            <Card className="gap-0 border-border/80 shadow-none">
              <CardHeader className="px-5 pt-5 pb-3">
                <CardTitle className="text-base">Pemeriksaan kondisi</CardTitle>
                <p className="text-xs text-muted-foreground">Pilih status sesuai kondisi fisik yang ditemukan</p>
              </CardHeader>
              <CardContent className="space-y-2 px-5 pb-5">
                {[
                  ["Baik", "Kembali ke koleksi tersedia", "green"],
                  ["Rusak ringan", "Alihkan ke pemeriksaan petugas", "amber"],
                  ["Rusak berat / hilang", "Tindak lanjuti dan catat alasan", "rose"],
                ].map(([label, detail, tone]) => (
                  <div key={label} className="flex items-center gap-3 rounded-lg border border-border/70 p-3">
                    <span className={`size-2 rounded-full ${tone === "green" ? "bg-secondary" : tone === "amber" ? "bg-accent" : "bg-foreground"}`} />
                    <div>
                      <p className="text-sm font-medium">{label}</p>
                      <p className="mt-0.5 text-xs text-muted-foreground">{detail}</p>
                    </div>
                  </div>
                ))}
                <p className="pt-2 text-[11px] leading-5 text-muted-foreground">
                  Eksemplar rusak atau hilang tidak otomatis kembali ke status tersedia.
                </p>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="loans" className="mt-0">
          <Card className="gap-0 overflow-hidden border-border/80 shadow-none">
            <CardHeader className="px-5 pt-5 pb-3">
              <CardTitle className="text-base">Pinjaman berjalan</CardTitle>
              <p className="mt-1 text-xs text-muted-foreground">Pantau status, tanggal jatuh tempo, dan keterlambatan.</p>
            </CardHeader>
            <CardContent className="p-0">
              <BackendNeeded />
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="reservations" className="mt-0">
          <div className="mb-4 grid gap-3 sm:grid-cols-3">
            <MetricCard label="Dalam antrean" value="—" detail="Belum terhubung" icon={UsersRound} tint="blue" />
            <MetricCard label="Siap diambil" value="—" detail="Belum terhubung" icon={BookOpenCheck} tint="green" />
            <MetricCard label="Waktu tunggu rata-rata" value="—" detail="Belum terhubung" icon={Clock3} tint="violet" />
          </div>
          <Card className="gap-0 overflow-hidden border-border/80 shadow-none">
            <CardHeader className="px-5 pt-5 pb-3">
              <CardTitle className="text-base">Antrean reservasi</CardTitle>
              <p className="mt-1 text-xs text-muted-foreground">Urutan antrean dan batas waktu pengambilan</p>
            </CardHeader>
            <CardContent className="p-0">
              <BackendNeeded />
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="payments" className="mt-0">
          <div className="mb-4 grid gap-3 sm:grid-cols-3">
            <MetricCard label="Tagihan terbuka" value="—" detail="Belum terhubung" icon={ShieldAlert} tint="orange" />
            <MetricCard label="Pembayaran bulan ini" value="—" detail="Belum terhubung" icon={CircleCheck} tint="green" />
            <MetricCard label="Menunggu verifikasi" value="—" detail="Belum terhubung" icon={Clock3} tint="blue" />
          </div>
          <Card className="gap-0 overflow-hidden border-border/80 shadow-none">
            <CardHeader className="px-5 pt-5 pb-3">
              <CardTitle className="text-base">Riwayat pembayaran</CardTitle>
              <p className="mt-1 text-xs text-muted-foreground">Pembayaran tersimpan sebagai transaksi dan tidak dihapus.</p>
            </CardHeader>
            <CardContent className="p-0">
              <BackendNeeded />
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}

export function MembersPage() {
  const [rows, setRows] = useState<DataRow[]>([]);
  const [filter, setFilter] = useState("semua");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => { fetch("/api/members").then(async (response) => { const body = await response.json(); if (!response.ok) throw new Error(body.error); setRows(body.rows); }).catch((cause: unknown) => setError(cause instanceof Error ? cause.message : "Gagal memuat data anggota.")).finally(() => setLoading(false)); }, []);
  const filteredRows = useMemo(() => filter === "aktif" ? rows.filter((row) => row.status === "Aktif") : filter === "perhatian" ? rows.filter((row) => row.status !== "Aktif") : rows, [filter, rows]);
  return <div className="space-y-6">
    <PageHeader eyebrow="Keanggotaan" title="Kelola anggota" description="Pantau profil, kategori, aktivitas pinjaman, dan kewajiban anggota." />
    <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4"><MetricCard label="Total anggota" value={String(rows.length)} detail="data tersimpan" icon={UsersRound} tint="blue" /><MetricCard label="Aktif" value={String(rows.filter((row) => row.status === "Aktif").length)} detail="status aktif" icon={CircleCheck} tint="green" /><MetricCard label="Perlu perhatian" value={String(rows.filter((row) => row.status !== "Aktif").length)} detail="status lain" icon={Clock3} tint="orange" /></section>
    <Card className="gap-0 overflow-hidden border-border/80 shadow-none"><div className="border-b border-border/70 px-4 pt-4"><Tabs value={filter} onValueChange={(value) => setFilter(String(value))}><TabsList className="h-9"><TabsTrigger value="semua">Semua anggota</TabsTrigger><TabsTrigger value="aktif">Aktif</TabsTrigger><TabsTrigger value="perhatian">Perlu perhatian</TabsTrigger></TabsList></Tabs></div>{loading ? <p className="p-6 text-sm text-muted-foreground">Memuat data anggota…</p> : error ? <p className="p-6 text-sm text-destructive">{error}</p> : filteredRows.length === 0 ? <p className="p-6 text-sm text-muted-foreground">Tidak ada data anggota.</p> : <DataTable rows={filteredRows} columns={memberColumns} searchPlaceholder="Cari nomor, nama, atau kontak anggota..." />}</Card>
  </div>;
}

export function CatalogPage() {
  const [rows, setRows] = useState<DataRow[]>([]);
  const [query, setQuery] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  useEffect(() => { fetch("/api/catalog").then(async (response) => { const body = await response.json(); if (!response.ok) throw new Error(body.error); setRows(body.rows); }).catch((cause: unknown) => setError(cause instanceof Error ? cause.message : "Gagal memuat data katalog.")).finally(() => setLoading(false)); }, []);
  const visibleRows = useMemo(() => rows.filter((row) => `${row.judul} ${row.pengarang} ${row.kategori}`.toLocaleLowerCase("id-ID").includes(query.toLocaleLowerCase("id-ID"))), [query, rows]);
  return <div className="space-y-6"><PageHeader eyebrow="Katalog & koleksi" title="Katalog perpustakaan" description="Telusuri rekaman bibliografi dan agregat eksemplar fisik." /><section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3"><MetricCard label="Judul bibliografi" value={String(rows.length)} detail="data tersimpan" icon={BookOpenCheck} tint="blue" /><MetricCard label="Total eksemplar" value={String(rows.reduce((sum, row) => sum + Number(row.eksemplar), 0))} detail="semua status" icon={BookCopy} tint="violet" /><MetricCard label="Tersedia dipinjam" value={String(rows.reduce((sum, row) => sum + Number(row.tersedia), 0))} detail="status tersedia" icon={CircleCheck} tint="green" /></section><Card className="gap-0 overflow-hidden border-border/80 shadow-none"><div className="flex flex-col gap-3 border-b border-border/70 p-4 sm:flex-row sm:items-center sm:justify-between"><div className="relative w-full sm:max-w-xs"><Search className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" /><Input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Judul, pengarang, subjek..." className="h-9 pl-9" /></div></div>{loading ? <p className="p-6 text-sm text-muted-foreground">Memuat katalog…</p> : error ? <p className="p-6 text-sm text-destructive">{error}</p> : visibleRows.length === 0 ? <p className="p-6 text-sm text-muted-foreground">Tidak ada rekaman bibliografi.</p> : <DataTable rows={visibleRows} columns={bibliographyColumns} searchPlaceholder="Cari judul, pengarang, atau kategori..." />}</Card></div>;
}
