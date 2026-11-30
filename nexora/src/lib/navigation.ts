import type { Permission } from "@/lib/auth/permissions";

export type NavItem = {
  label: string;
  href: string;
  icon: string;
  module?: string;
  perm?: Permission;
  children?: { label: string; href: string; perm?: Permission }[];
};

export type NavSection = { label: string; items: NavItem[] };

export const NAVIGATION: NavSection[] = [
  {
    label: "Visão geral",
    items: [
      { label: "Painel", href: "/app", icon: "layout-dashboard" },
    ],
  },
  {
    label: "Comercial",
    items: [
      {
        label: "CRM", href: "/app/crm/clientes", icon: "users", module: "crm", perm: "crm.read",
        children: [
          { label: "Clientes", href: "/app/crm/clientes" },
          { label: "Funil", href: "/app/crm/funil" },
          { label: "Contatos", href: "/app/crm/contatos" },
        ],
      },
      {
        label: "Vendas", href: "/app/vendas/pedidos", icon: "shopping-bag", module: "sales", perm: "sales.read",
        children: [
          { label: "Pedidos", href: "/app/vendas/pedidos" },
          { label: "Orçamentos", href: "/app/vendas/orcamentos" },
          { label: "Contratos", href: "/app/vendas/contratos" },
          { label: "Produtos", href: "/app/vendas/produtos" },
          { label: "Serviços", href: "/app/vendas/servicos" },
        ],
      },
      { label: "Marketing", href: "/app/marketing/campanhas", icon: "megaphone", module: "marketing", perm: "marketing.read" },
    ],
  },
  {
    label: "Operação",
    items: [
      {
        label: "Financeiro", href: "/app/financeiro", icon: "wallet", module: "finance", perm: "finance.read",
        children: [
          { label: "Visão geral", href: "/app/financeiro" },
          { label: "Lançamentos", href: "/app/financeiro/lancamentos" },
          { label: "DRE gerencial", href: "/app/financeiro/dre" },
          { label: "Contas", href: "/app/financeiro/contas" },
          { label: "Categorias", href: "/app/financeiro/categorias" },
          { label: "Centros de custo", href: "/app/financeiro/centros-de-custo" },
        ],
      },
      {
        label: "Estoque", href: "/app/estoque", icon: "boxes", module: "inventory", perm: "inventory.read",
        children: [
          { label: "Saldos", href: "/app/estoque" },
          { label: "Movimentações", href: "/app/estoque/movimentacoes" },
          { label: "Depósitos", href: "/app/estoque/depositos" },
          { label: "Inventários", href: "/app/estoque/inventarios" },
        ],
      },
      {
        label: "Compras", href: "/app/compras/pedidos", icon: "truck", module: "purchasing", perm: "purchasing.read",
        children: [
          { label: "Pedidos de compra", href: "/app/compras/pedidos" },
          { label: "Fornecedores", href: "/app/compras/fornecedores" },
        ],
      },
      {
        label: "Produção", href: "/app/producao/ordens", icon: "factory", module: "production", perm: "production.read",
        children: [
          { label: "Ordens de produção", href: "/app/producao/ordens" },
          { label: "Fichas técnicas", href: "/app/producao/fichas" },
        ],
      },
      {
        label: "Serviços", href: "/app/servicos/ordens", icon: "wrench", module: "services", perm: "services.read",
        children: [
          { label: "Ordens de serviço", href: "/app/servicos/ordens" },
          { label: "Agenda", href: "/app/servicos/agenda" },
        ],
      },
    ],
  },
  {
    label: "Equipe",
    items: [
      { label: "Tarefas", href: "/app/tarefas", icon: "list-checks", module: "tasks", perm: "tasks.read" },
      {
        label: "Pessoas", href: "/app/pessoas/colaboradores", icon: "id-card", module: "people", perm: "people.read",
        children: [
          { label: "Colaboradores", href: "/app/pessoas/colaboradores" },
          { label: "Departamentos", href: "/app/pessoas/departamentos" },
          { label: "Metas", href: "/app/pessoas/metas" },
        ],
      },
      { label: "Relatórios", href: "/app/relatorios", icon: "bar-chart-3", module: "reports", perm: "reports.read" },
    ],
  },
];

/** `customers`: termo do nicho para "Clientes" (ex.: "Pacientes"). */
export function visibleNavigation(modules: ReadonlySet<string>, perms: ReadonlySet<string>, customers = "Clientes") {
  return NAVIGATION.map((s) => ({
    ...s,
    items: s.items
      .filter((i) => (!i.module || modules.has(i.module)) && (!i.perm || perms.has(i.perm)))
      .map((i) => (i.children ? { ...i, children: i.children.map((c) => (c.label === "Clientes" ? { ...c, label: customers } : c)) } : i)),
  })).filter((s) => s.items.length > 0);
}
