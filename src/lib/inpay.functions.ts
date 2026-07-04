import { createServerFn } from "@tanstack/react-start";

// Real inPAY.uz REST API integration.
// Docs: https://inpay.uz/api/
//
// Flow:
//  1. GET  /api/v1/authorization/?merchant_id=&merchant_token=  →  bearer_token (24h)
//  2. POST /api/v1/create/ with { merchant_id, token, amount, payment_method, callback_url }
//     →  { success, order_id, pay_url }
//
// We cache the bearer token in-memory per worker instance for 24h.

interface CachedToken {
  token: string;
  expiresAt: number;
}
let cachedToken: CachedToken | null = null;

async function getBearerToken(): Promise<string> {
  const merchantId = process.env.INPAY_MERCHANT_ID;
  const token = process.env.INPAY_MERCHANT_TOKEN;
  if (!merchantId || !token) throw new Error("Inpay credentials missing");

  if (cachedToken && cachedToken.expiresAt > Date.now() + 60_000) {
    return cachedToken.token;
  }

  const url = `https://inpay.uz/api/v1/authorization/?merchant_id=${encodeURIComponent(
    merchantId,
  )}&merchant_token=${encodeURIComponent(token)}`;

  const res = await fetch(url, { headers: { Accept: "application/json" } });
  const txt = await res.text();
  if (!res.ok) throw new Error(`Inpay auth failed [${res.status}]: ${txt.slice(0, 200)}`);
  let json: { success?: boolean; bearer_token?: string; message?: string } = {};
  try {
    json = JSON.parse(txt);
  } catch {
    throw new Error(`Inpay auth: invalid JSON response`);
  }
  if (!json.success || !json.bearer_token) {
    throw new Error(`Inpay auth: ${json.message ?? "no token"}`);
  }
  cachedToken = {
    token: json.bearer_token,
    // Bearer tokens are valid 24h; cache 23h to be safe
    expiresAt: Date.now() + 23 * 60 * 60 * 1000,
  };
  return cachedToken.token;
}

export type InpayMethod = "click" | "payme" | "inPAY";

export const createInpayInvoice = createServerFn({ method: "POST" })
  .inputValidator(
    (input: {
      amount: number;
      orderId: string;
      paymentMethod: InpayMethod;
      description?: string;
      phone?: string;
      callbackUrl?: string;
    }) => {
      if (!input || typeof input.amount !== "number" || input.amount < 1000)
        throw new Error("amount must be ≥ 1000 UZS");
      if (!input.orderId || typeof input.orderId !== "string")
        throw new Error("orderId required");
      if (!["click", "payme", "inPAY"].includes(input.paymentMethod))
        throw new Error("invalid paymentMethod");
      return input;
    },
  )
  .handler(async ({ data }) => {
    const merchantId = process.env.INPAY_MERCHANT_ID!;
    const merchantToken = process.env.INPAY_MERCHANT_TOKEN!;

    const bearer = await getBearerToken();

    const body: Record<string, unknown> = {
      merchant_id: merchantId,
      token: merchantToken,
      amount: Math.round(data.amount),
      description: data.description ?? `ZOODI buyurtma #${data.orderId}`,
      payment_method: data.paymentMethod,
    };
    if (data.phone) body.phone = data.phone.replace(/\D/g, "");
    if (data.callbackUrl) body.callback_url = data.callbackUrl;

    const res = await fetch("https://inpay.uz/api/v1/create/", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${bearer}`,
        Accept: "application/json",
      },
      body: JSON.stringify(body),
    });
    const txt = await res.text();
    if (!res.ok) throw new Error(`Inpay create failed [${res.status}]: ${txt.slice(0, 300)}`);

    let json: {
      success?: boolean;
      order_id?: string;
      pay_url?: string;
      message?: string;
      error_code?: string;
    } = {};
    try {
      json = JSON.parse(txt);
    } catch {
      throw new Error("Inpay create: invalid JSON response");
    }
    if (!json.success || !json.pay_url) {
      throw new Error(`Inpay: ${json.error_code ?? ""} ${json.message ?? "unknown error"}`.trim());
    }

    return {
      url: json.pay_url,
      inpayOrderId: json.order_id ?? null,
    };
  });

export const getInpayTransactionStatus = createServerFn({ method: "POST" })
  .inputValidator((input: { orderId: string; initData: string }) => {
    if (!input?.orderId) throw new Error("orderId required");
    if (!input?.initData) throw new Error("initData required");
    return input;
  })
  .handler(async ({ data }) => {
    // Verify the caller owns the order (or is admin).
    const { verifyTelegramInitDataValue } = await import("./telegram-auth.server");
    const botToken = process.env.TELEGRAM_BOT_TOKEN;
    if (!botToken) throw new Error("Telegram bot token sozlanmagan");
    const verification = verifyTelegramInitDataValue(data.initData, botToken);
    if (!verification.ok || !verification.user) throw new Error("Telegram tekshiruvi muvaffaqiyatsiz");
    const userId = verification.user.id;

    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: row } = await supabaseAdmin
      .from("orders")
      .select("telegram_id")
      .eq("inpay_order_id", data.orderId)
      .maybeSingle();
    const { ADMIN_TELEGRAM_ID } = await import("./app-config");
    const adminId = Number(process.env.ADMIN_TELEGRAM_ID || ADMIN_TELEGRAM_ID);
    if (!row || (row.telegram_id !== userId && userId !== adminId)) {
      throw new Error("Ruxsat yo'q");
    }

    const res = await fetch(
      `https://inpay.uz/api/v1/transactions/?order_id=${encodeURIComponent(data.orderId)}`,
      { headers: { Accept: "application/json" } },
    );
    const txt = await res.text();
    if (!res.ok) throw new Error(`Inpay status failed [${res.status}]: ${txt.slice(0, 200)}`);
    return JSON.parse(txt) as {
      success: boolean;
      order_id: string;
      status: "pending" | "success" | "failed" | "cancelled";
      amount: number;
      payment_method: string;
      created_at: string;
      paid_at?: string;
    };
  });
