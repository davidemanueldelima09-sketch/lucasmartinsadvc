export const ROLES = ["owner", "admin", "manager", "member", "viewer"] as const;
export type Role = (typeof ROLES)[number];

export const ROLE_LABEL: Record<Role, string> = {
  owner: "Proprietário",
  admin: "Administrador",
  manager: "Gestor",
  member: "Colaborador",
  viewer: "Leitura",
};

export type Area =
  | "crm" | "catalog" | "sales" | "finance" | "inventory" | "purchasing"
  | "production" | "services" | "people" | "tasks" | "marketing";

export type Permission =
  | `${Area}.${"read" | "write" | "delete"}`
  | "reports.read" | "ai.use" | "settings.manage" | "members.manage"
  | "billing.read" | "billing.manage" | "audit.read";

export function can(perms: ReadonlySet<string>, perm: Permission) {
  return perms.has(perm);
}
