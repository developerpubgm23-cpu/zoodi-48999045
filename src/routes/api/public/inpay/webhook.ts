import { createFileRoute } from "@tanstack/react-router";

// inPAY.uz webhook receiver.
// Body example: { order_id, status: "success"|"failed"|"cancelled", transaction_id }
export const Route = createFileRoute("/api/public/inpay/webhook")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        // Require a shared secret to prevent unsigned webhook forgery.
        // Configure INPAY_WEBHOOK_SECRET on both sides and pass it as
        // ?secret=... or X-Inpay-Secret header from inPAY.
        const expected = process.env.INPAY_WEBHOOK_SECRET;
        if (expected) {
          const url = new URL(request.url);
          const supplied =
            request.headers.get("x-inpay-secret") ??
            url.searchParams.get("secret") ??
            "";
          if (supplied !== expected) {
            return new Response("Unauthorized", { status: 401 });
          }
        }

        let payload: {
          order_id?: string;
          status?: string;
          amount?: string | number;
          transaction_id?: number | string;
        };
        try {
          payload = await request.json();
        } catch {
          return new Response("Invalid JSON", { status: 400 });
        }

        if (!payload?.order_id) return new Response("OK", { status: 200 });

        try {
          const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
          const { data: rows, error } = await supabaseAdmin
            .from("orders")
            .select("id,status")
            .eq("inpay_order_id", payload.order_id)
            .limit(1);
          if (error) throw error;

          const order = rows?.[0];
          if (order) {
            const newStatus =
              payload.status === "success"
                ? "paid"
                : payload.status === "failed" || payload.status === "cancelled"
                  ? "cancelled"
                  : "pending";

            await supabaseAdmin.from("orders").update({ status: newStatus }).eq("id", order.id);
            if (newStatus !== order.status) {
              await supabaseAdmin.from("order_status_events").insert({
                order_id: order.id,
                previous_status: order.status,
                new_status: newStatus,
                note: `inPAY ${payload.transaction_id ?? ""}`.trim(),
                actor_telegram_id: null,
              });
            }
          }
        } catch (error) {
          console.error("inpay webhook error", error);
        }

        return new Response("OK", { status: 200 });
      },
    },
  },
});
