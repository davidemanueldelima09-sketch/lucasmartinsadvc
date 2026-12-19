import { describe, expect, it } from "vitest";
import { buildSchema } from "@/lib/resources/schema";
import { todayISO } from "@/lib/utils/dates";
import type { FieldDef } from "@/lib/resources/types";

const fields: FieldDef[] = [
  { name: "starts_at", label: "Início", type: "datetime", required: true },
  { name: "ends_at", label: "Fim", type: "datetime" },
];

describe("datas e fuso horário", () => {
  it("hoje segue Brasília, não UTC (às 23h de Brasília ainda é hoje)", () => {
    expect(todayISO(new Date("2026-11-30T02:30:00Z"))).toBe("2026-11-29");
    expect(todayISO(new Date("2026-11-30T03:30:00Z"))).toBe("2026-11-30");
  });

  it("horário sem fuso vale como horário de Brasília", () => {
    const r = buildSchema(fields).safeParse({ starts_at: "2026-12-01T10:00", ends_at: "" });
    expect(r.success).toBe(true);
    expect(r.success && r.data.starts_at).toBe("2026-12-01T13:00:00.000Z");
  });

  it("horário com fuso (enviado pelo navegador) é mantido", () => {
    const r = buildSchema(fields).safeParse({ starts_at: "2026-12-01T13:00:00.000Z", ends_at: "" });
    expect(r.success && r.data.starts_at).toBe("2026-12-01T13:00:00.000Z");
  });

  it("vazio em campo obrigatório vira erro de validação, não exceção", () => {
    const r = buildSchema(fields).safeParse({ starts_at: "", ends_at: "" });
    expect(r.success).toBe(false);
  });

  it("data impossível é recusada", () => {
    expect(buildSchema(fields).safeParse({ starts_at: "2026-13-45T99:99", ends_at: "" }).success).toBe(false);
  });
});
