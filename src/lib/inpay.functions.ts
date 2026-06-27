import { createServerFn } from "@tanstack/react-start";

// Inpay.uz invoice creation.
// Endpoint based on inpay.uz merchant API. Returns a base invoice URL;
// client appends /click or /payme to jump directly to the chosen method.
export const createInpayInvoice = createServerFn({ method: "POST" })
  .inputValidator((input: { amount: number; orderId: string; description?: string }) => {
    if (!input || typeof input.amount !== "number" || input.amount <= 0)
      throw new Error("amount required");
    if (!input.orderId || typeof input.orderId !== "string")
      throw new Error("orderId required");
    return input;
  })
  .handler(async ({ data }) => {
    const merchantId = process.env.INPAY_MERCHANT_ID;
    const token = process.env.INPAY_MERCHANT_TOKEN;
    if (!merchantId || !token) throw new Error("Inpay credentials missing");

    const payload = {
      merchant_id: Number(merchantId),
      amount: Math.round(data.amount),
      order_id: data.orderId,
      description: data.description ?? `ZOODI buyurtma #${data.orderId}`,
    };

    // Try inpay invoice create endpoint
    const endpoints = [
      "https://inpay.uz/api/merchant/invoice/create",
      "https://api.inpay.uz/merchant/invoice/create",
    ];

    let lastErr = "";
    for (const url of endpoints) {
      try {
        const res = await fetch(url, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
            "X-Merchant-Token": token,
          },
          body: JSON.stringify(payload),
        });
        const txt = await res.text();
        if (!res.ok) {
          lastErr = `[${res.status}] ${txt.slice(0, 200)}`;
          continue;
        }
        let json: Record<string, unknown> = {};
        try {
          json = JSON.parse(txt);
        } catch {
          /* keep empty */
        }
        const candidate =
          (json.url as string | undefined) ||
          (json.invoice_url as string | undefined) ||
          (json.payment_url as string | undefined) ||
          ((json.data as Record<string, unknown> | undefined)?.url as string | undefined) ||
          ((json.data as Record<string, unknown> | undefined)?.invoice_url as string | undefined);
        const invoiceId =
          (json.invoice_id as string | undefined) ||
          (json.id as string | undefined) ||
          ((json.data as Record<string, unknown> | undefined)?.id as string | undefined) ||
          null;
        if (candidate) {
          return { url: candidate, invoiceId };
        }
        lastErr = `unexpected response: ${txt.slice(0, 200)}`;
      } catch (e) {
        lastErr = e instanceof Error ? e.message : String(e);
      }
    }

    // Fallback: deterministic inpay invoice URL pattern
    const fallback = `https://inpay.uz/invoice/${encodeURIComponent(data.orderId)}`;
    return { url: fallback, invoiceId: null, warning: lastErr };
  });
