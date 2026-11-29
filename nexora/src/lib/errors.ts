/** Traduz erros do Postgres/PostgREST em mensagens seguras para o usuário. */
export function friendlyDbError(error: { code?: string; message?: string } | null | undefined): string {
  if (!error) return "Erro inesperado.";
  switch (error.code) {
    case "23505":
      return "Já existe um registro com esses dados (valor duplicado).";
    case "23502":
      return "Preencha os campos obrigatórios.";
    case "23503":
      return "Este registro está vinculado a outros dados ou referencia um item inválido.";
    case "23514":
    case "22023":
    case "55000":
    case "54000":
    case "P0002":
      // mensagens de regras de negócio escritas por nós nas funções SQL
      return error.message ?? "Operação não permitida.";
    case "42501":
      return error.message?.startsWith("Permissão negada") || error.message?.includes("plano") || error.message?.includes("proprietário") || error.message?.includes("papel")
        ? error.message
        : "Ação bloqueada: verifique seu papel na empresa, se o módulo faz parte do seu plano e se a assinatura está ativa.";
    case "28000":
      return "Sessão expirada. Entre novamente.";
    case "22P02":
      return "Valor em formato inválido.";
    case "PGRST116":
      return "Registro não encontrado.";
    default:
      return "Não foi possível concluir a operação. Tente novamente.";
  }
}
