import { NextResponse } from "next/server";
import { requirePermission } from "@/lib/auth";
import { getPostgresPool } from "@/lib/db";

const invalid = (error: string) => NextResponse.json({ error }, { status: 400 });

export async function GET() {
  if (!(await requirePermission("catalog.read"))) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  try {
    const { rows } = await getPostgresPool().query(`
      SELECT r.id::text AS id, r.title AS judul,
        COALESCE(string_agg(DISTINCT a.display_name, ', ' ORDER BY a.display_name), '—') AS pengarang,
        COALESCE(string_agg(DISTINCT s.name, ', ' ORDER BY s.name), '—') AS kategori,
        COALESCE(r.publication_year::text, '—') AS tahun,
        COUNT(DISTINCT c.id)::text AS eksemplar,
        COUNT(DISTINCT c.id) FILTER (WHERE c.status = 'available')::text AS tersedia,
        CASE WHEN COUNT(c.id) = 0 THEN 'Tanpa eksemplar' ELSE 'Tercatat' END AS status
      FROM bibliographic_records r
      LEFT JOIN record_authors ra ON ra.record_id = r.id LEFT JOIN authors a ON a.id = ra.author_id
      LEFT JOIN record_subjects rs ON rs.record_id = r.id LEFT JOIN subjects s ON s.id = rs.subject_id
      LEFT JOIN copies c ON c.record_id = r.id
      GROUP BY r.id ORDER BY r.title`);
    return NextResponse.json({ rows });
  } catch {
    return NextResponse.json({ error: "Gagal memuat data katalog." }, { status: 500 });
  }
}

export async function OPTIONS() { return NextResponse.json({ error: "Gunakan endpoint daftar metadata untuk pilihan katalog." }, { status: 405 }); }
async function save(request: Request, id?: string) {
  if (!(await requirePermission("catalog.write"))) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  let body: Record<string, unknown>;
  try { body = await request.json(); } catch { return invalid("Body harus berupa JSON yang valid."); }
  const title = typeof body.title === "string" ? body.title.trim() : "";
  if (!title) return invalid("Judul wajib diisi.");
  const year = body.publication_year == null || body.publication_year === "" ? null : Number(body.publication_year);
  if (year !== null && (!Number.isInteger(year) || year < 1000 || year > 9999)) return invalid("Tahun terbit tidak valid.");
  const mediaTypeId = body.media_type_id == null || body.media_type_id === "" ? null : Number(body.media_type_id);
  try {
    const pool = getPostgresPool();
    if (id) {
      const result = await pool.query("UPDATE bibliographic_records SET title=$1,publication_year=$2,updated_at=now() WHERE id=$3 RETURNING id::text AS id", [title, year, id]);
      if (!result.rowCount) return NextResponse.json({ error: "Rekaman tidak ditemukan." }, { status: 404 });
      return NextResponse.json({ id: result.rows[0].id });
    }
    if (!mediaTypeId || !Number.isSafeInteger(mediaTypeId) || mediaTypeId < 1) return invalid("media_type_id wajib diisi.");
    const result = await pool.query("INSERT INTO bibliographic_records(title,publication_year,media_type_id) VALUES($1,$2,$3) RETURNING id::text AS id", [title, year, mediaTypeId]);
    return NextResponse.json({ id: result.rows[0].id }, { status: 201 });
  } catch (error) {
    const code = (error as { code?: string }).code;
    if (code === "23503") return invalid("Jenis media tidak ditemukan.");
    if (code === "23505") return NextResponse.json({ error: "ISBN sudah digunakan." }, { status: 409 });
    return NextResponse.json({ error: "Gagal menyimpan rekaman katalog." }, { status: 500 });
  }
}
export async function POST(request: Request) { return save(request); }
