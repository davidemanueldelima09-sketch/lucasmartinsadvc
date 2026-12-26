import { describe, expect, it } from "vitest";
import { NICHES, NICHE_GROUPS, getNiche, nicheMatchesSegment, vocabFor, DEFAULT_VOCAB, nicheForModules, nicheUsesPeople, stepText } from "@/lib/niches";

const SEGMENTS = ["retail", "services", "industry", "clinic", "salon", "restaurant", "workshop", "construction", "education", "events", "transport"];
const ROUTES = [
  "/app/crm/clientes/novo", "/app/vendas/pedidos/novo", "/app/vendas/orcamentos/novo", "/app/servicos/agenda/novo",
  "/app/servicos/ordens/novo", "/app/vendas/produtos/novo", "/app/estoque/movimentacoes/novo", "/app/compras/pedidos/novo",
  "/app/producao/ordens/novo", "/app/financeiro/lancamentos/novo", "/app/vendas/contratos/novo",
];

describe("nichos", () => {
  it("têm slug único e no formato aceito pelo banco", () => {
    const slugs = NICHES.map((n) => n.slug);
    expect(new Set(slugs).size).toBe(slugs.length);
    for (const s of slugs) expect(s).toMatch(/^[a-z0-9-]{2,40}$/);
  });

  it("apontam para segmentos e grupos existentes", () => {
    for (const n of NICHES) {
      expect(SEGMENTS).toContain(n.segment);
      expect(Object.keys(NICHE_GROUPS)).toContain(n.group);
    }
  });

  it("atalhos levam a telas que existem", () => {
    for (const n of NICHES) for (const a of n.actions) expect(ROUTES).toContain(a.href);
  });

  it("cobrem os exemplos pedidos pelo dono", () => {
    for (const slug of ["dentistas", "pediatras", "restaurantes", "mercados"]) expect(getNiche(slug)).toBeDefined();
  });

  it("valida a combinação nicho × segmento", () => {
    expect(nicheMatchesSegment("dentistas", "clinic")).toBe(true);
    expect(nicheMatchesSegment("dentistas", "retail")).toBe(false);
    expect(nicheMatchesSegment("inexistente", "clinic")).toBe(false);
  });

  it("usa o vocabulário do nicho e cai no padrão sem nicho", () => {
    expect(vocabFor("dentistas").customers).toBe("Pacientes");
    expect(vocabFor(null)).toEqual(DEFAULT_VOCAB);
    expect(vocabFor("nao-existe")).toEqual(DEFAULT_VOCAB);
  });
});

describe("vocabulário do nicho nas telas", () => {
  const def = {
    key: "crm/clientes", title: "Clientes", singular: "cliente", description: "Carteira de clientes e leads.",
    columns: [{ label: "Cliente" }, { label: "Status" }], fields: [{ label: "Cliente" }], filters: [{ label: "Status" }],
  };
  it("dentistas: Clientes vira Pacientes", async () => {
    const { localizeCustomer } = await import("@/lib/niches");
    const d = localizeCustomer(def, "dentistas");
    expect(d.title).toBe("Pacientes");
    expect(d.singular).toBe("paciente");
    expect(d.description).toBe("Carteira de pacientes e leads.");
    expect(d.columns?.[0].label).toBe("Paciente");
    expect(d.fields?.[0].label).toBe("Paciente");
  });
  it("sem nicho ou nicho que usa 'Cliente': nada muda", async () => {
    const { localizeCustomer } = await import("@/lib/niches");
    expect(localizeCustomer(def, null)).toBe(def);
    expect(localizeCustomer(def, "mercados")).toBe(def);
  });
  it("em outros cadastros só troca a coluna/campo Cliente", async () => {
    const { localizeCustomer } = await import("@/lib/niches");
    const agenda = { ...def, key: "servicos/agenda", title: "Agenda", singular: "agendamento" };
    const d = localizeCustomer(agenda, "pediatras");
    expect(d.title).toBe("Agenda");
    expect(d.columns?.[0].label).toBe("Paciente");
  });

  it("sem Produção no plano, a padaria não mostra atalho, destaque nem passo de produção", () => {
    const padaria = getNiche("padarias")!;
    const semProducao = nicheForModules(padaria, (m) => m !== "production");
    expect(semProducao.actions.map((a) => a.module)).not.toContain("production");
    expect(semProducao.focus).not.toContain("production");
    expect(semProducao.firstSteps.map(stepText).join(" ")).not.toMatch(/ficha/i);
    expect(semProducao.how.map((h) => h.title).join(" ")).not.toMatch(/Produção/);
    expect(semProducao.firstSteps.length).toBeGreaterThan(0);
    // Com Produção, nada some
    expect(nicheForModules(padaria, () => true)).toEqual(padaria);
  });

  it("todo passo ou explicação que cita ficha técnica/ordem de produção depende do módulo Produção", () => {
    for (const n of NICHES) {
      const view = nicheForModules(n, (m) => m !== "production");
      const text = [...view.firstSteps.map(stepText), ...view.how.map((h) => `${h.title} ${h.text}`)].join(" ");
      expect(text, n.slug).not.toMatch(/ficha técnica|fichas técnicas|ordem de produção/i);
    }
  });

  it("sem Compras no plano, nenhum nicho manda cadastrar fornecedores nem explica compras", () => {
    for (const n of NICHES) {
      const view = nicheForModules(n, (m) => m !== "purchasing");
      const text = [...view.firstSteps.map(stepText), ...view.how.map((h) => `${h.title} ${h.text}`)].join(" ");
      expect(text, n.slug).not.toMatch(/cadastre[^.]*fornecedor|pedidos? de compra|compras (de (fornecedor|material|insumos)|com recebimento)|fornecedores e compras/i);
      expect(view.firstSteps.length, n.slug).toBeGreaterThan(1);
      expect(view.how.length, n.slug).toBeGreaterThan(1);
    }
    // Com Compras, o passo continua lá
    expect(nicheForModules(getNiche("padarias")!, () => true).firstSteps.map(stepText)).toContain("Cadastre os fornecedores");
    // Distribuidora sem Compras ainda cadastra os clientes
    const dist = nicheForModules(getNiche("distribuidoras")!, (m) => m !== "purchasing").firstSteps.map(stepText);
    expect(dist).toContain("Cadastre os clientes");
  });

  it("sem Pessoas nem Serviços, nenhum nicho manda usar Pessoas, Agenda ou OS", () => {
    for (const n of NICHES) {
      const view = nicheForModules(n, (m) => m !== "people" && m !== "services");
      const text = [...view.firstSteps.map(stepText), ...view.how.map((h) => `${h.title} ${h.text}`)].join(" ");
      expect(text, n.slug).not.toMatch(/em Pessoas|agenda|ordens? de serviço|marque (as|os) (consultas|sessões|horários|atendimentos)/i);
      expect(text, n.slug).not.toMatch(/\bOS\b/); // sigla em maiúsculas; "os" é artigo
      expect(view.firstSteps.length, n.slug).toBeGreaterThan(1);
      expect(view.how.length, n.slug).toBeGreaterThan(1);
    }
    // Só com Serviços, a agenda fica e a equipe some
    const dentista = nicheForModules(getNiche("dentistas")!, (m) => m !== "people").firstSteps.map(stepText);
    expect(dentista).toContain("Marque as consultas da semana na Agenda");
    expect(dentista.join(" ")).not.toMatch(/em Pessoas/);
  });

  it("nicheUsesPeople: só os nichos que mandam cadastrar a equipe em Pessoas", () => {
    for (const n of NICHES) expect(nicheUsesPeople(n), n.slug).toBe(/em Pessoas/.test(n.firstSteps.map(stepText).join(" ")));
    expect(nicheUsesPeople(getNiche("dentistas")!)).toBe(true);
    expect(nicheUsesPeople(getNiche("mercados")!)).toBe(false);
  });

  it("sem nenhum módulo, o painel ainda tem um destaque (caixa)", () => {
    for (const n of NICHES) expect(nicheForModules(n, () => false).focus.length).toBeGreaterThan(0);
  });
  it("não prometem o que o sistema não faz (Jurídico 01/12)", () => {
    // Sem agenda recorrente, comissão, repasse, reajuste, turmas, resultado por centro de custo
    // nem conta a receber gerada pela agenda.
    const proibido = /semana(is|l)|toda semana|comiss|repasse|reajuste|turma|vira atendimento|atendimento vira|resultado de cada|quando veio/i;
    for (const n of NICHES) {
      const textos = [n.tagline, ...n.pains, ...n.how.flatMap((h) => [h.title, h.text]), ...n.firstSteps.map(stepText)];
      for (const t of textos) expect(t, `${n.slug}: ${t}`).not.toMatch(proibido);
    }
  });
});
