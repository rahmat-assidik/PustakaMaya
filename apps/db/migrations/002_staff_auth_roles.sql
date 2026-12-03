INSERT INTO roles (code, name) VALUES
  ('administrator', 'Administrator sistem'),
  ('library_head', 'Kepala perpustakaan'),
  ('circulation_officer', 'Petugas sirkulasi'),
  ('cataloger', 'Pustakawan / kataloger'),
  ('acquisitions_officer', 'Petugas pengadaan'),
  ('auditor', 'Auditor / pembaca laporan'),
  ('member', 'Anggota')
ON CONFLICT (code) DO UPDATE SET name = EXCLUDED.name;

ALTER TABLE staff_users ALTER COLUMN password_hash TYPE text;
ALTER TABLE staff_users ADD CONSTRAINT staff_users_password_hash_format
  CHECK (password_hash LIKE 'scrypt:%:%');
CREATE UNIQUE INDEX staff_roles_one_role_per_staff_idx ON staff_roles(staff_id);
