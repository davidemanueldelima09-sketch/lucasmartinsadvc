/**
 * O projeto Supabase de produção é compartilhado com outro app (Gestão 3D, tabelas g3d_*):
 * nem toda conta em auth.users/profiles é do NEXORA. Conta do NEXORA = aceitou os Termos no
 * cadastro, participa de alguma empresa ou é superadmin.
 */
export function nexoraUserIds(groups: { user_id: string | null }[][]): Set<string> {
  const ids = new Set<string>();
  for (const rows of groups) for (const r of rows) if (r.user_id) ids.add(r.user_id);
  return ids;
}
