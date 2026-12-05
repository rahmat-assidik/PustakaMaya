import { NextResponse } from "next/server";
import { requirePermission } from "@/lib/auth";
import { getPostgresPool } from "@/lib/db";
const validId = (id: string) => /^[1-9]\d*$/.test(id);
const bad = (message: string) => NextResponse.json({ error: message }, { status: 400 });
export async function PUT(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!validId(id)) return bad("ID bibliografi tidak valid.");
  if (!(await requirePermission("catalog.write"))) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  let body: Record<string, unknown>; try { body = await request.json(); } catch { return bad("Body harus berupa JSON yang valid."); }
  if (typeof body.title !== "string" || !body.title.trim() || !Number.isSafeInteger(body.media_type_id) || Number(body.media_type_id) < 1) return bad("title dan media_type_id wajib diisi.");
  if (body.publication_year != null && body.publication_year !== "" && (!Number.isInteger(body.publication_year) || Number(body.publication_year) < 1000 || Number(body.publication_year) > 9999)) return bad("publication_year harus antara 1000 dan 9999.");
  for (const k of ["subtitle", "isbn", "edition", "description"]) if (body[k] != null && typeof body[k] !== "string") return bad(`${k} harus berupa teks atau null.`);
  for (const k of ["publisher_id", "language_id"]) if (body[k] != null && body[k] !== "" && (!Number.isSafeInteger(body[k]) || Number(body[k]) < 1)) return bad(`${k} tidak valid.`);
  const authors: number[] = Array.isArray(body.author_ids) ? body.author_ids as number[] : body.author_ids == null ? [] : [NaN];
  const subjects: number[] = Array.isArray(body.subject_ids) ? body.subject_ids as number[] : body.subject_ids == null ? [] : [NaN];
  const idsOkay = (v: number[]) => v.every((n) => Number.isSafeInteger(n) && n > 0) && new Set(v).size === v.length;
  if (!idsOkay(authors) || !idsOkay(subjects)) return bad("author_ids dan subject_ids harus berupa daftar ID unik yang valid.");
  const client = await getPostgresPool().connect();
  try {
    await client.query("BEGIN");
    const changed = await client.query(`UPDATE bibliographic_records SET title=$1,subtitle=$2,publisher_id=$3,publication_year=$4,edition=$5,isbn=$6,language_id=$7,media_type_id=$8,description=$9,updated_at=now() WHERE id=$10 RETURNING id`, [body.title.trim(),body.subtitle || null,body.publisher_id || null,body.publication_year || null,body.edition || null,body.isbn || null,body.language_id || null,body.media_type_id,body.description || null,id]);
    if (!changed.rowCount) { await client.query("ROLLBACK"); return NextResponse.json({ error: "Bibliografi tidak ditemukan." }, { status: 404 }); }
    await client.query("DELETE FROM record_authors WHERE record_id=$1", [id]); await client.query("DELETE FROM record_subjects WHERE record_id=$1", [id]);
    for(let i=0;i<authors.length;i++) await client.query("INSERT INTO record_authors(record_id,author_id,author_order) VALUES($1,$2,$3)",[id,authors[i],i+1]);
    for(const subject of subjects) await client.query("INSERT INTO record_subjects(record_id,subject_id) VALUES($1,$2)",[id,subject]);
    await client.query("COMMIT"); return NextResponse.json({ id });
  } catch(error) { await client.query("ROLLBACK"); const code=(error as {code?:string}).code; if(code==="23505") return NextResponse.json({error:"ISBN atau data bibliografi sudah digunakan."},{status:409}); if(code==="23503"||code==="23514"||code==="22P02") return bad("Data bibliografi atau relasi tidak valid."); return NextResponse.json({error:"Gagal menyimpan data katalog."},{status:500}); }
  finally { client.release(); }
}
export async function DELETE(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!(await requirePermission("catalog.write"))) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { id } = await params; if (!validId(id)) return bad("ID bibliografi tidak valid.");
  const pool=getPostgresPool();
  try {
    const result=await pool.query(`DELETE FROM bibliographic_records r WHERE r.id=$1 AND NOT EXISTS(SELECT 1 FROM copies c WHERE c.record_id=r.id) AND NOT EXISTS(SELECT 1 FROM reservations x WHERE x.record_id=r.id) AND NOT EXISTS(SELECT 1 FROM acquisition_order_lines l WHERE l.record_id=r.id) RETURNING r.id`,[id]);
    if(result.rowCount) return NextResponse.json({deleted:true});
    const exists=await pool.query("SELECT 1 FROM bibliographic_records WHERE id=$1",[id]);
    if(!exists.rowCount) return NextResponse.json({error:"Bibliografi tidak ditemukan."},{status:404});
    return NextResponse.json({error:"Bibliografi memiliki eksemplar atau referensi dan tidak dapat dihapus."},{status:409});
  } catch(error) { if((error as {code?:string}).code==="23503") return NextResponse.json({error:"Bibliografi memiliki referensi dan tidak dapat dihapus."},{status:409}); return NextResponse.json({error:"Gagal menghapus bibliografi."},{status:500}); }
}
