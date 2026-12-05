import { NextResponse } from "next/server";
import { requirePermission } from "@/lib/auth";
import { getPostgresPool } from "@/lib/db";

const statuses = new Set(["pending", "active", "suspended", "expired", "closed"]);
function invalid(message: string) { return NextResponse.json({ error: message }, { status: 400 }); }
function conflict(message = "Anggota memiliki riwayat atau referensi dan tidak dapat dihapus.") { return NextResponse.json({ error: message }, { status: 409 }); }
function dateValid(value: unknown) { if (value == null || value === "") return true; if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false; const date = new Date(`${value}T00:00:00Z`); return !Number.isNaN(date.valueOf()) && date.toISOString().slice(0, 10) === value; }

async function save(request: Request, id: string | null) {
  if (!(await requirePermission("members.manage"))) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  let body: Record<string, unknown>;
  try { body = await request.json(); } catch { return invalid("Body harus berupa JSON yang valid."); }
  if (typeof body.member_number !== "string" || !body.member_number.trim() || typeof body.full_name !== "string" || !body.full_name.trim() || ![body.member_type_id, body.home_branch_id].every((v) => typeof v === "number" && Number.isSafeInteger(v) && v > 0)) return invalid("member_number, full_name, member_type_id, dan home_branch_id wajib diisi dengan format valid.");
  for (const key of ["email", "phone", "address"]) if (body[key] != null && typeof body[key] !== "string") return invalid(`${key} harus berupa teks atau null.`);
  if (!dateValid(body.joined_on) || !dateValid(body.expires_on)) return invalid("Tanggal harus menggunakan format YYYY-MM-DD.");
  if (body.status !== undefined && (typeof body.status !== "string" || !statuses.has(body.status))) return invalid("Status anggota tidak valid.");
  const pool = getPostgresPool();
  try {
    const values = [body.member_number.trim(), body.full_name.trim(), body.email ?? null, body.phone ?? null, body.address ?? null, body.member_type_id, body.home_branch_id, body.joined_on || null, body.expires_on || null, body.status ?? null];
    if (id) {
      const result = await pool.query(`UPDATE members SET member_number=$1,full_name=$2,email=$3,phone=$4,address=$5,member_type_id=$6,home_branch_id=$7,joined_on=COALESCE($8::date,joined_on),expires_on=$9::date,status=COALESCE($10,status),updated_at=now() WHERE id=$11 RETURNING id::text AS id`, [...values, id]);
      if (!result.rowCount) return NextResponse.json({ error: "Anggota tidak ditemukan." }, { status: 404 });
      return NextResponse.json({ id: result.rows[0].id });
    }
    const result = await pool.query(`INSERT INTO members(member_number,full_name,email,phone,address,member_type_id,home_branch_id,joined_on,expires_on,status) VALUES($1,$2,$3,$4,$5,$6,$7,COALESCE($8::date,CURRENT_DATE),$9::date,COALESCE($10,'pending')) RETURNING id::text AS id`, values);
    return NextResponse.json({ id: result.rows[0].id }, { status: 201 });
  } catch (error) {
    const code = (error as { code?: string }).code;
    if (code === "23505") return conflict("Nomor anggota sudah digunakan.");
    if (code === "23503") return invalid("Jenis anggota atau cabang tidak ditemukan.");
    if (code === "23514" || code === "22007") return invalid("Data anggota tidak sesuai aturan atau tanggal.");
    return NextResponse.json({ error: "Gagal menyimpan anggota." }, { status: 500 });
  }
}
export async function POST(request: Request) { return save(request, null); }
export async function PUT(request: Request, { params }: { params: Promise<{ id: string }> }) { const { id } = await params; return /^[1-9]\d*$/.test(id) ? save(request, id) : invalid("ID anggota tidak valid."); }
export async function DELETE(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!(await requirePermission("members.manage"))) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { id } = await params;
  if (!/^[1-9]\d*$/.test(id)) return invalid("ID anggota tidak valid.");
  const client = await getPostgresPool().connect();
  try {
    await client.query("BEGIN");
    const found = await client.query("SELECT id FROM members WHERE id=$1 FOR UPDATE", [id]);
    if (!found.rowCount) { await client.query("ROLLBACK"); return NextResponse.json({ error: "Anggota tidak ditemukan." }, { status: 404 }); }
    const history = await client.query("SELECT EXISTS(SELECT 1 FROM loans WHERE member_id=$1) OR EXISTS(SELECT 1 FROM reservations WHERE member_id=$1) AS used", [id]);
    if (history.rows[0].used) { await client.query("ROLLBACK"); return conflict(); }
    await client.query("DELETE FROM members WHERE id=$1", [id]); await client.query("COMMIT");
    return NextResponse.json({ deleted: true });
  } catch (error) { await client.query("ROLLBACK"); if ((error as { code?: string }).code === "23503") return conflict(); return NextResponse.json({ error: "Gagal menghapus anggota." }, { status: 500 }); }
  finally { client.release(); }
}
