/** Programa de indicação: o código do link fica num cookie até a empresa ser criada no onboarding. */
export const REF_COOKIE = "nx_ref";
export const REF_CODE = /^[a-z0-9]{6,16}$/;

export function parseRefCode(raw: unknown): string | null {
  const v = typeof raw === "string" ? raw.trim().toLowerCase() : "";
  return REF_CODE.test(v) ? v : null;
}

export const refCookieOptions = {
  httpOnly: true, sameSite: "lax" as const, secure: process.env.NODE_ENV === "production", path: "/", maxAge: 60 * 60 * 24 * 30,
};

export function referralLink(code: string) {
  return `${(process.env.NEXT_PUBLIC_APP_URL ?? "").replace(/\/$/, "")}/r/${code}`;
}

/** Regras exibidas no app e no site (fonte única). */
export const REFERRAL_RULES = {
  /** Dias a mais no teste grátis para quem cria conta por um link de indicação. */
  referredExtraDays: 7,
  customerRewardMonths: 1,
  partnerCommissionPct: 20,
};
