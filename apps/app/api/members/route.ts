import { NextResponse } from "next/server";
import { requirePermission } from "@/lib/auth";
import { getPostgresPool } from "@/lib/db";

export async function POST(request: Request) {
  if (!(await requirePermission("members.manage"))) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  let b: Record<string, unknown>; try { b = await request.json(); } catch { return NextResponse.json({ error: "Body harus berupa JSON yang valid." }, { status: 400 }); }
  if (typeof b.member_number !== "string" || !b.member_number.trim() || typeof b.full_name !== "string" || !b.full_name.trim() || ![b.member_type_id,b.home_branch_id].every(v=>typeof v==="number"&&Number.isSafeInteger(v)&&v>0)) return NextResponse.json({error:"member_number, full_name, member_type_id, dan home_branch_id wajib diisi dengan format valid."},{status:400});
  try { const r=await getPostgresPool().query(`INSERT INTO members(member_number,full_name,email,phone,address,member_type_id,home_branch_id,joined_on,expires_on,status) VALUES($1,$2,$3,$4,$5,$6,$7,COALESCE($8::date,CURRENT_DATE),$9::date,COALESCE($10,'pending')) RETURNING id::text AS id`,[b.member_number.trim(),b.full_name.trim(),b.email??null,b.phone??null,b.address??null,b.member_type_id,b.home_branch_id,b.joined_on||null,b.expires_on||null,b.status??null]); return NextResponse.json({id:r.rows[0].id},{status:201}); }
  catch(e) { const code=(e as {code?:string}).code; if(code==="23505") return NextResponse.json({error:"Nomor anggota sudah digunakan."},{status:409}); if(code==="23503"||code==="23514"||code==="22007") return NextResponse.json({error:"Data anggota atau referensi tidak valid."},{status:400}); return NextResponse.json({error:"Gagal menyimpan anggota."},{status:500}); }
}

export async function GET() {
  if (!(await requirePermission("members.read"))) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  try {
    const { rows } = await getPostgresPool().query(`
      SELECT m.id::text AS id, m.member_number AS nomor, m.full_name AS nama, mt.name AS kategori,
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
