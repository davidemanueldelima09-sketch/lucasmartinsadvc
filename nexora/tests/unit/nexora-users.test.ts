import { describe, expect, it } from "vitest";
import { nexoraUserIds } from "@/lib/admin/nexora-users";

describe("contas do NEXORA no Supabase compartilhado", () => {
  it("une aceites, membros e superadmins sem repetir", () => {
    const ids = nexoraUserIds([[{ user_id: "a" }, { user_id: "a" }], [{ user_id: "b" }, { user_id: null }], [{ user_id: "a" }, { user_id: "c" }]]);
    expect([...ids].sort()).toEqual(["a", "b", "c"]);
  });
  it("conta do outro app (sem aceite, sem empresa) fica de fora", () => {
    expect(nexoraUserIds([[{ user_id: "nexora" }], [], []]).has("g3d")).toBe(false);
  });
});
