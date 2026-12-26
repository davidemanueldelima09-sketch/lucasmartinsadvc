import "server-only";
import { timingSafeEqual } from "node:crypto";

/** A Vercel Cron envia "Authorization: Bearer <CRON_SECRET>". */
export function isCronAuthorized(header: string | null) {
  const secret = process.env.CRON_SECRET;
  const h = header ?? "";
  const expected = `Bearer ${secret ?? ""}`;
  return Boolean(secret && secret.length >= 16) && h.length === expected.length && timingSafeEqual(Buffer.from(h), Buffer.from(expected));
}
