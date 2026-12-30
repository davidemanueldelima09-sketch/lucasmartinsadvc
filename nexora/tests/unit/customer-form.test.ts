import { describe, expect, it } from "vitest";
import { getResource } from "@/lib/resources/registry";
import { buildSchema, fieldsForModules } from "@/lib/resources/schema";
import { nicheServesPeople, personalizeCustomerForm } from "@/lib/niches";

const def = getResource("crm/clientes")!;
const field = (d: typeof def, name: string) => d.fields.find((f) => f.name === name)!;

describe("cadastro de cliente por nicho", () => {
  it("saúde, beleza, academia e escola atendem pessoas; os demais seguem como empresa", () => {
    for (const s of ["dentistas", "barbearias", "academias", "escolas-e-cursos"]) expect(nicheServesPeople(s), s).toBe(true);
    for (const s of ["industrias", "transportadoras", "eventos-e-buffets", "mercados", null, "nao-existe"]) expect(nicheServesPeople(s), String(s)).toBe(false);
  });
  it("em nicho de pessoas: rótulo Nome e Tipo pessoa física, sem alterar o registro original", () => {
    const d = personalizeCustomerForm(def, "saloes-de-beleza");
    expect(field(d, "name").label).toBe("Nome");
    expect(field(d, "kind").defaultValue).toBe("person");
    expect(field(def, "kind").defaultValue).toBe("company");
    expect(personalizeCustomerForm(def, "industrias")).toBe(def);
  });
  it("à vista ficam só nome, telefone, e-mail e CPF/CNPJ", () => {
    expect(def.fields.filter((f) => !f.more).map((f) => f.name)).toEqual(["name", "phone", "email", "document"]);
  });
  it("sem Marketing, Campanha sai do formulário e da gravação (não apaga a campanha já salva)", () => {
    const fields = fieldsForModules(def.fields, new Set(["crm"]));
    expect(fields.some((f) => f.name === "campaign_id")).toBe(false);
    expect(Object.keys(buildSchema(fields, "update").shape)).not.toContain("campaign_id");
    expect(fieldsForModules(def.fields, new Set(["crm", "marketing"]))).toEqual(def.fields);
  });
});
