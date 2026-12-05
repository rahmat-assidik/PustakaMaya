import { randomBytes, scrypt as scryptCallback } from "node:crypto";
import { promisify } from "node:util";
import { createInterface } from "node:readline/promises";
import { stdin as input, stdout as output } from "node:process";
import { getPostgresPool } from "../lib/db";

const scrypt = promisify(scryptCallback);
const roles = ["administrator", "library_head", "circulation_officer", "cataloger", "acquisitions_officer", "auditor"] as const;

function readHidden(prompt: string): Promise<string> {
  if (!input.isTTY) throw new Error("Seed command requires an interactive terminal.");
  output.write(prompt);
  input.setRawMode(true);
  input.resume();
  return new Promise((resolve, reject) => {
    let value = "";
    const onData = (chunk: Buffer) => {
      for (const byte of chunk) {
        if (byte === 3) { cleanup(); output.write("\n"); reject(new Error("Cancelled.")); return; }
        if (byte === 10 || byte === 13) { cleanup(); output.write("\n"); resolve(value); return; }
        if (byte === 127 || byte === 8) {
          if (value.length) { value = value.slice(0, -1); output.write("\b \b"); }
          continue;
        }
        if (byte >= 32 && byte <= 126) value += String.fromCharCode(byte);
      }
    };
    const cleanup = () => { input.off("data", onData); input.setRawMode(false); input.pause(); };
    input.on("data", onData);
  });
}

async function main() {
  const rl = createInterface({ input, output });
  try {
    const email = (await rl.question("Staff email: ")).trim().toLowerCase();
    const name = (await rl.question("Full name: ")).trim();
    const password = await readHidden("Password: ");
    const confirmation = await readHidden("Confirm password: ");
    if (!email || !name || password.length < 12 || password !== confirmation) throw new Error("Email/name required; password must be 12+ characters and match.");
    const salt = randomBytes(16);
    const derived = (await scrypt(password, salt, 64)) as Buffer;
    const hash = `scrypt:${salt.toString("hex")}:${derived.toString("hex")}`;
    const pool = getPostgresPool();
    const client = await pool.connect();
    try {
      await client.query("BEGIN");
      const staff = await client.query<{ id: string }>(
        `INSERT INTO staff_users (email, full_name, password_hash) VALUES ($1, $2, $3)
         ON CONFLICT (email) DO UPDATE SET full_name = EXCLUDED.full_name, password_hash = EXCLUDED.password_hash, status = 'active', updated_at = now()
         RETURNING id`, [email, name, hash]);
      const role = await client.query<{ id: string }>("SELECT id FROM roles WHERE code = $1", [roles[0]]);
      if (!role.rows[0]) throw new Error("Administrator role is missing; run db:migrate first.");
      await client.query("INSERT INTO staff_roles (staff_id, role_id) VALUES ($1, $2) ON CONFLICT DO NOTHING", [staff.rows[0].id, role.rows[0].id]);
      await client.query("COMMIT");
      console.info(`Administrator account ready for ${email}.`);
    } catch (error) { await client.query("ROLLBACK"); throw error; } finally { client.release(); await pool.end(); }
  } finally { rl.close(); }
}

main().catch((error: unknown) => { console.error(error instanceof Error ? error.message : error); process.exitCode = 1; });
