import type { Area } from "@/lib/auth/permissions";
import type { BadgeTone } from "@/components/ui/badge";

export type Option = { value: string; label: string };

export type FieldType =
  | "text" | "email" | "tel" | "textarea" | "number" | "money" | "integer"
  | "date" | "datetime" | "select" | "relation" | "boolean" | "document" | "uf";

export type FieldDef = {
  name: string;
  label: string;
  type: FieldType;
  required?: boolean;
  placeholder?: string;
  hint?: string;
  options?: Option[];
  /** relação: tabela, coluna de rótulo e filtros fixos opcionais */
  relation?: { table: string; label: string; filter?: Record<string, string | boolean> };
  min?: number;
  max?: number;
  maxLength?: number;
  defaultValue?: string | number | boolean;
  /** date: ao criar, já vem com a data de hoje (Brasília) */
  defaultToday?: boolean;
  /** relation: ao criar, já vem selecionada quando só existe uma opção */
  preselectSingle?: boolean;
  /** largura no grid de 6 colunas */
  span?: 2 | 3 | 4 | 6;
  /** somente na criação */
  createOnly?: boolean;
  /** só existe para empresas com este módulo ativo (ex.: Campanha → marketing) */
  module?: string;
  /** só aparece quando outro campo tem este valor (ou quando já há valor salvo, para não esconder dado) */
  showWhen?: { field: string; equals: string };
  /** secundário: fica recolhido em "Mais dados" */
  more?: boolean;
};

export type ColumnFormat = "text" | "money" | "number" | "date" | "datetime" | "badge" | "document" | "doc-number" | "boolean";

export type ColumnDef = {
  key: string;
  label: string;
  format?: ColumnFormat;
  /** caminho em objeto relacionado: "customers.name" */
  path?: string;
  badges?: Record<string, [string, BadgeTone]>;
  prefix?: string;
  align?: "left" | "right";
  className?: string;
  primary?: boolean;
};

export type FilterDef = { key: string; label: string; options: Option[] };

export type ResourceDef = {
  key: string;
  table: string;
  module: string;
  area: Area;
  title: string;
  singular: string;
  feminine?: boolean;
  description: string;
  basePath: string;
  select: string;
  searchColumns: string[];
  orderBy: { column: string; ascending: boolean };
  columns: ColumnDef[];
  fields: FieldDef[];
  filters?: FilterDef[];
  /** Página de detalhe dedicada (ex.: pedidos com itens) */
  detailPath?: (id: string) => string;
  /** Após criar, abrir o detalhe em vez de voltar para a lista */
  openAfterCreate?: boolean;
  emptyHint?: string;
  /** Ajuste final dos valores validados antes de gravar (server-side) */
  transform?: (values: Record<string, unknown>) => Record<string, unknown>;
};
