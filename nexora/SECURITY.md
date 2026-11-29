# SECURITY — NEXORA

## Camadas
1. **Banco (fonte da verdade):** RLS em todas as tabelas, FKs compostas, funções `SECURITY DEFINER` com `search_path=''` e checagem explícita, triggers de proteção.
2. **Servidor:** `requireOrg/requirePermission/requireModule`, Zod em toda entrada, `organization_id` sempre do contexto, rate limit.
3. **Borda:** `proxy.ts` (sessão, rotas protegidas, descarte de headers forjados) e headers HTTP de segurança.

## Papéis (RBAC)
| Papel | Escopo |
|---|---|
| owner | tudo, inclusive `billing.manage` e gestão de proprietários |
| admin | tudo exceto `billing.manage` |
| manager | ler/editar/excluir em todas as áreas operacionais, relatórios, IA, auditoria, `billing.read` |
| member | ler/editar em CRM, catálogo, vendas, estoque, compras, produção, serviços, tarefas, marketing; `people.read`; IA. Sem financeiro e sem exclusões |
| viewer | somente leitura, sem financeiro, cobrança e auditoria |
Matriz completa visível em Configurações › Usuários e permissões.

## IDOR e escalada de privilégio
- FKs compostas impedem referência a registros de outro tenant.
- Updates/deletes sempre com `.eq("organization_id", ctx.org.id)` + RLS.
- `protect_profile_privileges`: usuário não altera `is_superadmin`.
- `guard_member_changes`: ninguém altera o próprio papel; só owner mexe em owners; sempre ≥1 owner.
- `protect_organization_fields`: `status`, `slug`, `created_by` só pelo servidor.
- Assinaturas, pagamentos e faturas: sem política de escrita para usuários.
- Superadmin: `requireSuperadmin()` (perfil via RLS) antes de qualquer uso de service role; ações auditadas (`action='admin'`).

## Segredos
- `.env.local` gitignored; `.env.example` sem valores. Produção: Secrets da Vercel.
- `SUPABASE_SERVICE_ROLE_KEY`, `ASAAS_API_KEY`, `ASAAS_WEBHOOK_TOKEN`, `ANTHROPIC_API_KEY` só no servidor (`server-only`).
- Webhook validado com `timingSafeEqual`.

## Rate limiting (`check_rate_limit` no Postgres)
login 20/5min por IP e 8/5min por e-mail · cadastro 5/h por IP · recuperação de senha 5/h · troca de senha 5/h · convites 30/h por org · contato 5/h por IP · IA 12/min por usuário · checkout e exportações limitados.

## Headers
`X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy`, `Strict-Transport-Security` (next.config.ts). `poweredByHeader: false`. CSP: pendente (ROADMAP).

## Autenticação
Supabase Auth (e-mail/senha, senha ≥10 com letras e números), callback com `next` restrito a caminhos internos, mensagens de erro que não enumeram usuários. Login registrado em `audit_logs` com IP.

## Logs e auditoria
`audit_logs` registra insert/update/delete das tabelas de negócio (diff por campo), login, exportações, ações de IA, cobrança e admin. Logs de aplicação não incluem segredos nem payloads de cartão (não trafegam).

## LGPD
- Retenção configurável por empresa (`organization_settings.data_retention_days`, 180–3650, padrão 1825). **Job de expurgo: pendente.**
- Acesso/exportação/exclusão de dados do titular: **procedimento manual** via superadmin + SQL (pendente automatizar).
- Termos e política de privacidade publicados como modelo, sujeitos a revisão jurídica.
- Backups: habilitar **PITR** no projeto Supabase de produção; backups diários incluídos nos planos pagos do Supabase.

## Checklist para cada mudança
RLS na tabela nova · teste SQL · Zod no servidor · permissão checada · sem service role desnecessário · sem segredo em log · `npm run test:db`.
