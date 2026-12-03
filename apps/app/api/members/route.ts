import { NextResponse } from "next/server";
import { requirePermission } from "@/lib/auth";
import { getPostgresPool } from "@/lib/db";

export async function GET() {
  if (!(await requirePermission("members.read"))) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  try {
    const { rows } = await getPostgresPool().query(`
      SELECT m.member_number AS nomor, m.full_name AS nama, mt.name AS kategori,
        b.name AS cabang, COUNT(DISTINCT l.id) FILTER (WHERE l.status = 'active')::text AS pinjaman,
        COALESCE('Rp' || to_char(SUM(DISTINCT f.amount - COALESCE(p.paid, 0)) FILTER (WHERE f.status IN ('unpaid','partially_paid')), 'FM999G999G990'), 'Rp0') AS saldo,
        CASE WHEN m.status = 'active' THEN 'Aktif' ELSE m.status END AS status
      FROM members m JOIN member_types mt ON mt.id = m.member_type_id
      JOIN branches b ON b.id = m.home_branch_id
      LEFT JOIN loans l ON l.member_id = m.id
      LEFT JOIN fines f ON f.loan_id = l.id
      LEFT JOIN LATERAL (SELECT SUM(fp.amount) AS paid FROM fine_payments fp WHERE fp.fine_id = f.id) p ON true
      GROUP BY m.id, mt.name, b.name ORDER BY m.member_number`);
    return NextResponse.json({ rows });
  } catch {
    return NextResponse.json({ error: "Gagal memuat data anggota." }, { status: 500 });
  }
}
