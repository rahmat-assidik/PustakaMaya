export const ROLES = {
  ADMIN: "administrator",
  LIBRARY_HEAD: "library_head",
  CIRCULATION: "circulation_officer",
  CATALOGER: "cataloger",
  ACQUISITIONS: "acquisitions_officer",
  AUDITOR: "auditor",
  MEMBER: "member",
} as const;

export type Role = (typeof ROLES)[keyof typeof ROLES];
export type Permission =
  | "dashboard.read"
  | "catalog.read"
  | "catalog.write"
  | "circulation.read"
  | "circulation.checkout"
  | "circulation.override"
  | "members.read"
  | "members.manage"
  | "acquisitions.read"
  | "acquisitions.write"
  | "inventory.read"
  | "inventory.write"
  | "reports.read"
  | "reports.export"
  | "settings.manage"
  | "audit.read"
  | "portal.self";

export const roleLabels: Record<Role, string> = {
  administrator: "Administrator sistem",
  library_head: "Kepala perpustakaan",
  circulation_officer: "Petugas sirkulasi",
  cataloger: "Pustakawan / kataloger",
  acquisitions_officer: "Petugas pengadaan",
  auditor: "Auditor / pembaca laporan",
  member: "Anggota",
};

const allStaff: Permission[] = [
  "dashboard.read", "catalog.read", "circulation.read", "members.read",
  "acquisitions.read", "inventory.read", "reports.read",
];

export const rolePermissions: Record<Role, Permission[]> = {
  administrator: [...allStaff, "catalog.write", "circulation.checkout", "circulation.override", "members.manage", "acquisitions.write", "inventory.write", "reports.export", "settings.manage", "audit.read"],
  library_head: [...allStaff, "catalog.write", "circulation.checkout", "circulation.override", "members.manage", "acquisitions.write", "inventory.write", "reports.export", "audit.read"],
  circulation_officer: [...allStaff, "circulation.checkout", "members.manage"],
  cataloger: [...allStaff, "catalog.write", "inventory.write"],
  acquisitions_officer: [...allStaff, "acquisitions.write"],
  auditor: ["dashboard.read", "catalog.read", "circulation.read", "members.read", "acquisitions.read", "inventory.read", "reports.read", "reports.export", "audit.read"],
  member: ["portal.self", "catalog.read"],
};

export const demoUsers = [
  { email: "admin@pustakamaya.id", name: "Aditya Rahman", role: ROLES.ADMIN, passwordEnv: "AUTH_ADMIN_PASSWORD" },
  { email: "sirkulasi@pustakamaya.id", name: "Nadia Pratama", role: ROLES.CIRCULATION, passwordEnv: "AUTH_CIRCULATION_PASSWORD" },
  { email: "katalog@pustakamaya.id", name: "Raka Wijaya", role: ROLES.CATALOGER, passwordEnv: "AUTH_CATALOGER_PASSWORD" },
  { email: "anggota@pustakamaya.id", name: "Nadia Putri", role: ROLES.MEMBER, passwordEnv: "AUTH_MEMBER_PASSWORD" },
] as const;

export function hasPermission(role: Role, permission: Permission) {
  return rolePermissions[role]?.includes(permission) ?? false;
}

export function canAccessPath(role: Role, pathname: string) {
  if (pathname.startsWith("/portal")) return role === ROLES.MEMBER || hasPermission(role, "portal.self");
  const requirements: Array<[string, Permission]> = [
    ["/administration", "settings.manage"], ["/reports", "reports.read"],
    ["/catalog", "catalog.read"], ["/circulation", "circulation.read"],
    ["/members", "members.read"], ["/acquisitions", "acquisitions.read"],
    ["/inventory", "inventory.read"], ["/", "dashboard.read"],
  ];
  return hasPermission(role, requirements.find(([path]) => path !== "/" && pathname.startsWith(path))?.[1] ?? "dashboard.read");
}
