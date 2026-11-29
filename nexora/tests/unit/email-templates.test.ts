import { describe, expect, it } from "vitest";
import { contactNotificationEmail, escapeHtml, invitationEmail, noticeEmail, safeUrl } from "@/lib/email/templates";

describe("templates de e-mail", () => {
  it("escapa HTML em valores informados por usuários", () => {
    expect(escapeHtml(`<script>alert("x")</script>&'`)).toBe("&lt;script&gt;alert(&quot;x&quot;)&lt;/script&gt;&amp;&#39;");
  });

  it("aceita somente links http(s)", () => {
    expect(safeUrl("javascript:alert(1)")).toBe("#");
    expect(safeUrl("nada")).toBe("#");
    expect(safeUrl("https://app.nexora.test/convite/abc")).toBe("https://app.nexora.test/convite/abc");
  });

  it("convite não injeta HTML do nome da empresa nem do convidante", () => {
    const m = invitationEmail({
      orgName: `<img src=x onerror=alert(1)>`,
      inviterName: `"><b>hack</b>`,
      roleLabel: "Gestor",
      link: "https://app.nexora.test/convite/tok",
      expiresAt: "2026-12-05T12:00:00Z",
    });
    expect(m.html).not.toContain("<img src=x");
    expect(m.html).not.toContain("<b>hack</b>");
    expect(m.html).toContain("&lt;img src=x onerror=alert(1)&gt;");
    expect(m.html).toContain('href="https://app.nexora.test/convite/tok"');
    expect(m.text).toContain("https://app.nexora.test/convite/tok");
  });

  it("notificação de contato escapa a mensagem", () => {
    const m = contactNotificationEmail({ name: "Ana", email: "ana@x.com", message: "<a href='http://mal'>clique</a>" });
    expect(m.html).not.toContain("<a href='http://mal'>");
    expect(m.subject).toBe("Novo contato pelo site: Ana");
  });

  it("aviso genérico com link inválido não gera href perigoso", () => {
    const m = noticeEmail({ title: "Oi", message: "linha1\nlinha2", cta: { label: "Abrir", url: "javascript:void(0)" } });
    expect(m.html).toContain('href="#"');
    expect(m.html).toContain("linha1<br>linha2");
  });
});
