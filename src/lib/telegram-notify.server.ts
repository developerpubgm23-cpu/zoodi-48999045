// Server-only Telegram Bot notifications for new orders.
// Sends a formatted order card to the admin chat with inline buttons.

import { ADMIN_TELEGRAM_ID } from "./app-config";
import type { OrderRecord } from "./orders";

interface InlineButton {
  text: string;
  callback_data?: string;
  url?: string;
}

function formatDate(iso: string): string {
  const d = iso ? new Date(iso) : new Date();
  const dd = String(d.getDate()).padStart(2, "0");
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const yy = d.getFullYear();
  return `${dd}.${mm}.${yy}`;
}

function fmt(n: number): string {
  return new Intl.NumberFormat("uz-UZ").format(Math.round(n));
}

function statusLabel(s: string): string {
  const map: Record<string, string> = {
    pending: "⏳ To'lov kutilmoqda",
    paid: "💰 To'landi",
    processing: "🔧 Jarayonda",
    shipped: "🚚 Yo'lda",
    delivered: "✅ Yetkazildi",
    cancelled: "❌ Bekor qilindi",
  };
  return map[s] ?? s;
}

function paymentStatus(s: string): string {
  if (s === "paid" || s === "processing" || s === "shipped" || s === "delivered")
    return "✅ To'langan";
  if (s === "cancelled") return "❌ Bekor qilingan";
  return "⏳ Kutilmoqda";
}

export async function notifyAdminNewOrder(order: OrderRecord): Promise<void> {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  const adminId = process.env.ADMIN_TELEGRAM_ID || String(ADMIN_TELEGRAM_ID);
  if (!token || !adminId) return;

  const shortId = order.id.slice(0, 8).toUpperCase();
  const productsTotal = order.items.reduce((s, i) => s + i.price * i.quantity, 0);

  const text =
    `🔗 ID: #${shortId}\n` +
    `📆 Yaratilgan sana: ${formatDate(order.created_at)}\n\n` +
    `👤 ${order.customer_name}\n` +
    `📞 ${order.phone}\n` +
    `📍 ${order.address || "—"}\n` +
    `🚚 BTS Express (0 so'm)\n\n` +
    `━━━━━━━━━━━━━━━━━━\n` +
    `🛍 Mahsulotlar narxi: ${fmt(productsTotal)} so'm\n` +
    `🎁 Chegirmalar: ${fmt(order.discount)} so'm\n` +
    `💵 Chegirma narxi: ${fmt(productsTotal - order.discount)} so'm\n` +
    `🚚 Yetkazib berish: 0 so'm\n` +
    `━━━━━━━━━━━━━━━━━━\n` +
    `💳 To'lov turi: ${order.payment_method === "cash" ? "Naqd" : "inPay"}\n` +
    `💰 To'lov miqdori: ${fmt(order.total)} so'm\n` +
    `📊 To'lov holati: ${paymentStatus(order.status)}\n` +
    `━━━━━━━━━━━━━━━━━━\n` +
    `📦 Status: ${statusLabel(order.status)}\n\n` +
    `📋 Eslatma: To'lovni amalga oshirganingizdan so'ng mahsulotlar buyurtma qilinadi!`;

  const row1: InlineButton[] = [];
  if (order.payment_url) {
    row1.push({ text: "💳 To'lov qilish", url: order.payment_url });
  } else {
    row1.push({ text: "💳 To'lov qilish", callback_data: `pay:${order.id}` });
  }
  row1.push({ text: "✅ To'lov qilingan", callback_data: `paid:${order.id}` });

  const keyboard = {
    inline_keyboard: [
      row1,
      [
        { text: "🛍 Mahsulotlar", callback_data: `items:${order.id}` },
        { text: "❌ Bekor qilish", callback_data: `cancel:${order.id}` },
      ],
      [
        { text: "🧾 Savdo cheki", callback_data: `receipt:${order.id}` },
        { text: "📦 Kargo holati", callback_data: `cargo:${order.id}` },
      ],
      [{ text: "⬅️ Ortga", callback_data: `back:${order.id}` }],
    ],
  };

  try {
    const res = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        chat_id: adminId,
        text,
        parse_mode: "HTML",
        reply_markup: keyboard,
        disable_web_page_preview: true,
      }),
    });
    if (!res.ok) {
      const body = await res.text();
      console.error("telegram notify failed", res.status, body.slice(0, 200));
    }

    // Also notify the customer if we have their telegram_id
    if (order.telegram_id) {
      await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          chat_id: order.telegram_id,
          text: `✅ Buyurtma qabul qilindi!\n\nID: #${shortId}\nJami: ${fmt(order.total)} so'm\nStatus: ${statusLabel(order.status)}${order.payment_url ? `\n\n👉 To'lovni yakunlash uchun: ${order.payment_url}` : ""}`,
          disable_web_page_preview: true,
        }),
      });
    }
  } catch (err) {
    console.error("telegram notify error", err);
  }
}
