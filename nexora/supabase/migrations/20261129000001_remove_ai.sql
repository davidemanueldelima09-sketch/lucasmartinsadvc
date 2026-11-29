-- NEXORA — remoção do módulo NEXORA AI (decisão do dono, 29/11/2026).
-- Remove o módulo, as recomendações, a permissão e os textos de plano.
-- As tabelas ai_* ficam no banco (sem uso) para não quebrar exportação/exclusão LGPD de dados antigos.
begin;

delete from public.organization_modules
where module_id in (select id from public.modules where key = 'ai');

delete from public.modules where key = 'ai';  -- recomendações saem em cascata

delete from public.permissions where key = 'ai.use';  -- role_permissions em cascata

delete from public.plan_features where label ilike '%NEXORA AI%';

commit;
