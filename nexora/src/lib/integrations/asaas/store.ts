import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";
import type { EventStore } from "./webhook";

export function supabaseEventStore(): EventStore {
  const db = createAdminClient();
  return {
    async insert(evt, raw) {
      const { error } = await db.from("asaas_webhook_events").insert({
        event_id: evt.id,
        event_type: evt.event,
        payment_id: evt.payment?.id ?? null,
        subscription_id: evt.payment?.subscription ?? evt.subscription?.id ?? null,
        payload: raw as never,
      });
      if (error?.code === "23505") return false;
      if (error) throw new Error(`persistência do evento falhou: ${error.message}`);
      return true;
    },
    async markProcessing(eventId) {
      const { data } = await db.from("asaas_webhook_events").select("attempts").eq("event_id", eventId).single();
      await db.from("asaas_webhook_events").update({ status: "processing", attempts: (data?.attempts ?? 0) + 1 }).eq("event_id", eventId);
    },
    async mark(eventId, status, error) {
      await db.from("asaas_webhook_events").update({ status, error: error ?? null, processed_at: new Date().toISOString() }).eq("event_id", eventId);
    },
  };
}
