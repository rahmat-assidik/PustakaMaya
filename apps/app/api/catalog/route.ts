import { NextResponse } from "next/server";
import { requirePermission } from "@/lib/auth";
import { getPostgresPool } from "@/lib/db";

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
        CASE WHEN COUNT(c.id) = 0 THEN 'Tanpa eksemplar' ELSE 'Tercatat' END AS status,
        COALESCE(string_agg(DISTINCT loc.name, ', ' ORDER BY loc.name) FILTER (WHERE loc.name IS NOT NULL), '—') AS lokasi,
        COALESCE(string_agg(DISTINCT br.name, ', ' ORDER BY br.name) FILTER (WHERE br.name IS NOT NULL), '—') AS cabang
      FROM bibliographic_records r
      LEFT JOIN record_authors ra ON ra.record_id = r.id LEFT JOIN authors a ON a.id = ra.author_id
      LEFT JOIN record_subjects rs ON rs.record_id = r.id LEFT JOIN subjects s ON s.id = rs.subject_id
      LEFT JOIN copies c ON c.record_id = r.id LEFT JOIN library_locations loc ON loc.id = c.location_id
      LEFT JOIN branches br ON br.id = loc.branch_id
      GROUP BY r.id ORDER BY r.title`);
    return NextResponse.json({ rows });
  } catch {
    return NextResponse.json({ error: "Gagal memuat data katalog." }, { status: 500 });
  }
}
