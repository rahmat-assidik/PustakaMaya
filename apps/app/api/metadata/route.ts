import { NextResponse } from "next/server";
import { requirePermission } from "@/lib/auth";
import { getPostgresPool } from "@/lib/db";

export async function GET() {
  if (!(await requirePermission("catalog.read")) || !(await requirePermission("members.read"))) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  try {
    const pool = getPostgresPool();
    const [memberTypes, branches, mediaTypes, authors, subjects, publishers, languages] = await Promise.all([
      pool.query("SELECT id::text AS id,name FROM member_types WHERE is_active ORDER BY name"),
      pool.query("SELECT id::text AS id,name FROM branches WHERE is_active ORDER BY name"),
      pool.query("SELECT id::text AS id,name FROM media_types ORDER BY name"),
      pool.query("SELECT id::text AS id,display_name AS name FROM authors ORDER BY display_name"),
      pool.query("SELECT id::text AS id,name FROM subjects ORDER BY name"),
      pool.query("SELECT id::text AS id,name FROM publishers ORDER BY name"),
      pool.query("SELECT id::text AS id,name FROM languages ORDER BY name"),
    ]);
    return NextResponse.json({ member_types: memberTypes.rows, branches: branches.rows, media_types: mediaTypes.rows, authors: authors.rows, subjects: subjects.rows, publishers: publishers.rows, languages: languages.rows });
  } catch { return NextResponse.json({ error: "Gagal memuat metadata." }, { status: 500 }); }
}
