-- NEXORA — Cadastro rápido de cliente em Vendas e Serviços (05/12/2026)
-- Problema (Design 03/12): nichos sem o módulo CRM (ex.: Padarias) não conseguem fazer a
-- primeira venda: pedido/orçamento/OS exigem cliente e só o CRM podia cadastrar clientes.
-- Solução: quem pode lançar vendas (sales.write) ou serviços (services.write) também pode
-- INCLUIR cliente. Editar e excluir clientes continua exigindo o CRM (crm.write/crm.delete).
-- has_permission já confere membro ativo, 2FA, assinatura que permite escrita e módulo/plano.
-- Idempotente.
drop policy if exists customers_quick_insert on public.customers;
create policy customers_quick_insert on public.customers for insert to authenticated
  with check (
    public.has_permission(organization_id, 'sales.write')
    or public.has_permission(organization_id, 'services.write')
  );
