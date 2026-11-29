-- =====================================================================
-- NEXORA — 0006 Dados de referência (necessários em produção)
-- Permissões, papéis, planos, módulos, segmentos e recomendações.
-- =====================================================================

insert into public.permissions (key, description) values
  ('crm.read', 'Ver clientes, contatos e funil'),
  ('crm.write', 'Criar e editar clientes, contatos e oportunidades'),
  ('crm.delete', 'Excluir registros de CRM'),
  ('catalog.read', 'Ver produtos e serviços'),
  ('catalog.write', 'Criar e editar produtos e serviços'),
  ('catalog.delete', 'Excluir produtos e serviços'),
  ('sales.read', 'Ver orçamentos, pedidos e contratos'),
  ('sales.write', 'Criar, editar e confirmar vendas'),
  ('sales.delete', 'Excluir documentos de venda'),
  ('finance.read', 'Ver financeiro'),
  ('finance.write', 'Lançar e liquidar contas'),
  ('finance.delete', 'Excluir lançamentos'),
  ('inventory.read', 'Ver estoque'),
  ('inventory.write', 'Movimentar estoque'),
  ('inventory.delete', 'Excluir registros de estoque'),
  ('purchasing.read', 'Ver compras e fornecedores'),
  ('purchasing.write', 'Criar e receber compras'),
  ('purchasing.delete', 'Excluir compras'),
  ('production.read', 'Ver produção'),
  ('production.write', 'Gerenciar ordens de produção'),
  ('production.delete', 'Excluir registros de produção'),
  ('services.read', 'Ver ordens de serviço e agenda'),
  ('services.write', 'Gerenciar ordens de serviço e agenda'),
  ('services.delete', 'Excluir ordens de serviço'),
  ('people.read', 'Ver colaboradores e metas'),
  ('people.write', 'Gerenciar colaboradores e metas'),
  ('people.delete', 'Excluir colaboradores'),
  ('tasks.read', 'Ver tarefas'),
  ('tasks.write', 'Criar e atualizar tarefas'),
  ('tasks.delete', 'Excluir tarefas'),
  ('marketing.read', 'Ver campanhas'),
  ('marketing.write', 'Gerenciar campanhas'),
  ('marketing.delete', 'Excluir campanhas'),
  ('reports.read', 'Acessar relatórios e exportações'),
  ('ai.use', 'Usar o NEXORA AI'),
  ('settings.manage', 'Configurar empresa e módulos'),
  ('members.manage', 'Convidar e gerenciar usuários'),
  ('billing.read', 'Ver assinatura e faturas'),
  ('billing.manage', 'Contratar, alterar e cancelar plano'),
  ('audit.read', 'Ver trilha de auditoria');

-- owner: tudo
insert into public.role_permissions (role, permission_key) select 'owner', key from public.permissions;
-- admin: tudo exceto gestão de cobrança
insert into public.role_permissions (role, permission_key) select 'admin', key from public.permissions where key <> 'billing.manage';
-- manager: leitura/escrita/exclusão operacional, relatórios, IA, auditoria
insert into public.role_permissions (role, permission_key)
  select 'manager', key from public.permissions
  where split_part(key, '.', 1) in ('crm','catalog','sales','finance','inventory','purchasing','production','services','people','tasks','marketing')
     or key in ('reports.read','ai.use','audit.read','billing.read');
-- member: operação do dia a dia (sem financeiro e sem exclusões)
insert into public.role_permissions (role, permission_key)
  select 'member', key from public.permissions
  where (split_part(key, '.', 1) in ('crm','catalog','sales','inventory','purchasing','production','services','tasks','marketing') and split_part(key, '.', 2) in ('read','write'))
     or key in ('people.read','ai.use');
-- viewer: somente leitura (sem financeiro)
insert into public.role_permissions (role, permission_key)
  select 'viewer', key from public.permissions
  where split_part(key, '.', 2) = 'read' and key not in ('finance.read','billing.read','audit.read');

-- ---------------------------------------------------------------------
-- Planos
-- ---------------------------------------------------------------------
insert into public.plans (code, name, description, rank, price_monthly, price_yearly, max_users, max_storage_mb, ai_messages_month, trial_days, highlight) values
  ('start', 'Start', 'Para quem está organizando a operação pela primeira vez.', 1, 129.00, 1290.00, 3, 2048, 50, 14, false),
  ('pro', 'Pro', 'Gestão completa para empresas em crescimento.', 2, 289.00, 2890.00, 10, 10240, 500, 14, true),
  ('business', 'Business', 'Operações com várias equipes, depósitos e produção.', 3, 649.00, 6490.00, 40, 51200, 3000, 14, false);

insert into public.plan_features (plan_id, label, sort_order)
select p.id, f.label, f.ord from public.plans p
join (values
  ('start', 'Até 3 usuários', 1), ('start', 'CRM, vendas e financeiro', 2), ('start', 'Estoque com 1 depósito', 3), ('start', '50 consultas ao NEXORA AI/mês', 4), ('start', 'Suporte por e-mail', 5),
  ('pro', 'Até 10 usuários', 1), ('pro', 'Todos os módulos do Start', 2), ('pro', 'Compras, serviços, agenda e metas', 3), ('pro', 'DRE gerencial e relatórios exportáveis', 4), ('pro', '500 consultas ao NEXORA AI/mês', 5), ('pro', 'Subdomínio próprio', 6),
  ('business', 'Até 40 usuários', 1), ('business', 'Todos os módulos do Pro', 2), ('business', 'Produção com fichas técnicas e custos', 3), ('business', 'Módulos especializados por segmento', 4), ('business', '3.000 consultas ao NEXORA AI/mês', 5), ('business', 'Suporte prioritário', 6)
) as f(code, label, ord) on f.code = p.code;

-- ---------------------------------------------------------------------
-- Módulos (min_plan_rank: 1 Start, 2 Pro, 3 Business)
-- ---------------------------------------------------------------------
insert into public.modules (key, name, description, category, icon, min_plan_rank, is_core, sort_order) values
  ('dashboard', 'Painel', 'Indicadores em tempo real do negócio.', 'core', 'layout-dashboard', 1, true, 0),
  ('settings', 'Configurações', 'Empresa, usuários, permissões e assinatura.', 'core', 'settings', 1, true, 1),
  ('notifications', 'Notificações', 'Alertas de estoque, cobrança e tarefas.', 'core', 'bell', 1, true, 2),
  ('crm', 'CRM', 'Clientes, contatos, histórico e funil comercial.', 'crm', 'users', 1, false, 10),
  ('sales', 'Vendas', 'Produtos, serviços, orçamentos, pedidos e contratos.', 'sales', 'shopping-bag', 1, false, 20),
  ('finance', 'Financeiro', 'Contas a pagar e receber, fluxo de caixa e DRE.', 'finance', 'wallet', 1, false, 30),
  ('inventory', 'Estoque', 'Depósitos, movimentações, transferências e inventário.', 'inventory', 'boxes', 1, false, 40),
  ('tasks', 'Tarefas', 'Tarefas da equipe com prioridade e prazo.', 'people', 'list-checks', 1, false, 45),
  ('reports', 'Relatórios', 'Relatórios de vendas, financeiro e estoque com exportação.', 'reports', 'bar-chart-3', 1, false, 50),
  ('ai', 'NEXORA AI', 'Assistente que responde com os dados da sua empresa.', 'ai', 'sparkles', 1, false, 60),
  ('purchasing', 'Compras', 'Solicitações, pedidos e recebimento de fornecedores.', 'purchasing', 'truck', 2, false, 70),
  ('services', 'Serviços', 'Ordens de serviço, técnicos e agenda.', 'services', 'wrench', 2, false, 80),
  ('people', 'Pessoas', 'Colaboradores, departamentos e metas.', 'people', 'id-card', 2, false, 90),
  ('marketing', 'Marketing', 'Campanhas, leads e relacionamento.', 'marketing', 'megaphone', 2, false, 100),
  ('production', 'Produção', 'Ordens de produção, fichas técnicas e custos.', 'production', 'factory', 3, false, 110),
  ('clinic', 'Clínicas', 'Agenda de pacientes, procedimentos e retornos.', 'specialized', 'stethoscope', 3, false, 200),
  ('salon', 'Salões', 'Agenda de profissionais e comandas.', 'specialized', 'scissors', 3, false, 201),
  ('restaurant', 'Restaurantes', 'Cardápio, fichas técnicas e controle de insumos.', 'specialized', 'utensils', 3, false, 202),
  ('workshop', 'Oficinas', 'OS por veículo, peças e mão de obra.', 'specialized', 'car', 3, false, 203),
  ('construction', 'Construção', 'Obras, medições e materiais.', 'specialized', 'hard-hat', 3, false, 204),
  ('education', 'Educação', 'Turmas, matrículas e mensalidades.', 'specialized', 'graduation-cap', 3, false, 205),
  ('events', 'Eventos', 'Eventos, fornecedores e cronogramas.', 'specialized', 'calendar-heart', 3, false, 206),
  ('transport', 'Transporte', 'Fretes, rotas e entregas.', 'specialized', 'route', 3, false, 207);

-- ---------------------------------------------------------------------
-- Segmentos
-- ---------------------------------------------------------------------
insert into public.segments (code, name, description, icon, sort_order) values
  ('retail', 'Comércio e varejo', 'Lojas físicas e virtuais, distribuidoras e atacado.', 'store', 1),
  ('services', 'Prestadores de serviços', 'Consultorias, agências, assistência técnica e profissionais liberais.', 'briefcase', 2),
  ('industry', 'Indústria', 'Fabricação, transformação e montagem.', 'factory', 3),
  ('clinic', 'Clínicas e saúde', 'Clínicas, consultórios, estética e bem-estar.', 'stethoscope', 4),
  ('salon', 'Salões e beleza', 'Salões, barbearias e spas.', 'scissors', 5),
  ('restaurant', 'Restaurantes e alimentação', 'Restaurantes, cafeterias, bares e delivery.', 'utensils', 6),
  ('workshop', 'Oficinas', 'Mecânicas, funilarias e autocenters.', 'car', 7),
  ('construction', 'Construção', 'Construtoras, empreiteiras e reformas.', 'hard-hat', 8),
  ('education', 'Educação', 'Escolas, cursos e treinamentos.', 'graduation-cap', 9),
  ('events', 'Eventos', 'Produtoras, buffets e cerimonial.', 'calendar-heart', 10),
  ('transport', 'Transporte e logística', 'Transportadoras, fretes e entregas.', 'route', 11);

insert into public.segment_module_recommendations (segment_id, module_id, level, reason)
select s.id, m.id, r.level::public.recommendation_level, r.reason
from (values
  ('retail','crm','essential','Base de clientes e histórico de compras'),
  ('retail','sales','essential','Pedidos e orçamentos do balcão ao atacado'),
  ('retail','inventory','essential','Controle de saldo e alertas de reposição'),
  ('retail','finance','essential','Caixa, contas a pagar e receber'),
  ('retail','purchasing','recommended','Reposição organizada com fornecedores'),
  ('retail','reports','recommended','Curva de vendas e margens'),
  ('retail','ai','recommended','Perguntas rápidas sobre vendas e estoque'),
  ('retail','marketing','optional','Campanhas para recompra'),
  ('services','crm','essential','Funil comercial e relacionamento'),
  ('services','sales','essential','Propostas, contratos e serviços'),
  ('services','finance','essential','Recebimentos recorrentes e despesas'),
  ('services','services','recommended','Ordens de serviço e agenda de técnicos'),
  ('services','tasks','recommended','Entrega organizada por equipe'),
  ('services','ai','recommended','Resumo de inadimplência e oportunidades'),
  ('services','people','optional','Metas por colaborador'),
  ('industry','sales','essential','Pedidos de clientes'),
  ('industry','inventory','essential','Matéria-prima e produto acabado'),
  ('industry','finance','essential','Custos e fluxo de caixa'),
  ('industry','purchasing','essential','Compra de insumos'),
  ('industry','production','recommended','Ordens de produção e fichas técnicas'),
  ('industry','crm','recommended','Carteira de clientes B2B'),
  ('industry','reports','recommended','Margem por produto'),
  ('clinic','crm','essential','Cadastro de pacientes'),
  ('clinic','services','essential','Agenda e atendimentos'),
  ('clinic','finance','essential','Recebimentos e repasses'),
  ('clinic','clinic','recommended','Fluxos específicos de clínicas'),
  ('clinic','tasks','optional','Retornos e pendências'),
  ('salon','crm','essential','Clientes e preferências'),
  ('salon','services','essential','Agenda de profissionais'),
  ('salon','finance','essential','Caixa diário e comissões'),
  ('salon','salon','recommended','Comandas e pacotes'),
  ('salon','inventory','optional','Produtos de revenda'),
  ('restaurant','inventory','essential','Insumos e perdas'),
  ('restaurant','finance','essential','Caixa e fornecedores'),
  ('restaurant','sales','essential','Pedidos e cardápio'),
  ('restaurant','purchasing','recommended','Compras de insumos'),
  ('restaurant','restaurant','recommended','Fichas técnicas e CMV'),
  ('restaurant','production','optional','Produção de pratos e preparos'),
  ('workshop','crm','essential','Clientes e veículos'),
  ('workshop','services','essential','Ordens de serviço'),
  ('workshop','inventory','essential','Peças em estoque'),
  ('workshop','finance','essential','Recebimentos'),
  ('workshop','workshop','recommended','OS por veículo'),
  ('workshop','purchasing','recommended','Compra de peças'),
  ('construction','finance','essential','Custos por obra'),
  ('construction','purchasing','essential','Materiais'),
  ('construction','inventory','recommended','Almoxarifado'),
  ('construction','construction','recommended','Medições e cronogramas'),
  ('construction','tasks','recommended','Pendências de obra'),
  ('construction','crm','optional','Clientes e propostas'),
  ('education','crm','essential','Alunos e responsáveis'),
  ('education','finance','essential','Mensalidades'),
  ('education','sales','recommended','Matrículas e contratos'),
  ('education','education','recommended','Turmas'),
  ('education','people','optional','Professores'),
  ('events','crm','essential','Clientes e leads'),
  ('events','sales','essential','Propostas e contratos'),
  ('events','finance','essential','Sinal e parcelas'),
  ('events','events','recommended','Cronograma do evento'),
  ('events','tasks','recommended','Checklists'),
  ('events','purchasing','optional','Fornecedores'),
  ('transport','crm','essential','Embarcadores'),
  ('transport','services','essential','Coletas e entregas'),
  ('transport','finance','essential','Fretes a receber'),
  ('transport','transport','recommended','Rotas'),
  ('transport','people','optional','Motoristas')
) as r(segment, module, level, reason)
join public.segments s on s.code = r.segment
join public.modules m on m.key = r.module;
