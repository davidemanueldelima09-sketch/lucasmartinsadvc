-- NEXORA — Itens de plano sem promessa que o sistema não cumpre (03/12/2026)
-- Revisão jurídica de 01/12 (empresa/juridico/2026-12.md, itens 1–3):
--  · Business "Módulos especializados por segmento": não há telas desses módulos → retirado.
--  · Pro "Subdomínio próprio": sem domínio próprio, não funciona em produção → retirado.
--  · Start "Suporte por e-mail" / Business "Suporte prioritário": não há canal de e-mail
--    nem fila prioritária → trocado pelo canal que existe (formulário de contato).
-- Só dados de referência; idempotente (pode rodar de novo sem efeito).
delete from public.plan_features pf using public.plans p
 where pf.plan_id = p.id
   and ((p.code = 'pro' and pf.label = 'Subdomínio próprio')
     or (p.code = 'business' and pf.label = 'Módulos especializados por segmento'));

update public.plan_features pf set label = 'Atendimento pelo formulário de contato'
  from public.plans p
 where pf.plan_id = p.id
   and ((p.code = 'start' and pf.label = 'Suporte por e-mail')
     or (p.code = 'business' and pf.label = 'Suporte prioritário'));
