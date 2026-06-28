import { createFileRoute } from "@tanstack/react-router";
import {
  collection,
  getDocs,
  query,
  where,
  updateDoc,
  doc,
  serverTimestamp,
} from "firebase/firestore";
import { db } from "@/lib/firebase";

// inPAY.uz webhook receiver.
// Docs: https://inpay.uz/api/  (Webhook notifications section)
// Body example:
//   { amount: "15000.00", status: "success"|"failed",
//     order_id: "1ff2f5...", transaction_id: 149, created_at: "..." }
//
// We respond 200 OK so inPAY does not retry; we find the matching local order by
// `inpay_order_id` and update status.

export const Route = createFileRoute("/api/public/inpay/webhook")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        let payload: {
          order_id?: string;
          status?: string;
          amount?: string | number;
          transaction_id?: number;
        };
        try {
          payload = await request.json();
        } catch {
          return new Response("Invalid JSON", { status: 400 });
        }

        if (!payload?.order_id) {
          return new Response("OK", { status: 200 });
        }

        try {
          const snap = await getDocs(
            query(
              collection(db(), "orders"),
              where("inpay_order_id", "==", payload.order_id),
            ),
          );
          if (!snap.empty) {
            const docRef = snap.docs[0].ref;
            const newStatus =
              payload.status === "success"
                ? "paid"
                : payload.status === "failed" || payload.status === "cancelled"
                  ? "cancelled"
                  : "pending";
            await updateDoc(doc(db(), "orders", docRef.id), {
              status: newStatus,
              updated_at: serverTimestamp(),
              inpay_payload: payload as unknown as Record<string, unknown>,
            });
          }
        } catch (e) {
          console.error("inpay webhook error", e);
          // Still respond 200 to avoid retry storms — log server-side
        }

        return new Response("OK", { status: 200 });
      },
    },
  },
});
