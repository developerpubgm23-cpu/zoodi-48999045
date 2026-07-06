import { createServerFn } from "@tanstack/react-start";
import { PRODUCTS, getProduct, type Product, type ProductBadge } from "./products";
import { ADMIN_TELEGRAM_ID, TELEGRAM_BOT_USERNAME, TELEGRAM_MINIAPP_NAME } from "./app-config";

export const listProducts = createServerFn({ method: "GET" })
  .inputValidator((input: { category?: string; query?: string } | undefined) => input ?? {})
  .handler(async ({ data }): Promise<Product[]> => {
    let items = PRODUCTS;
    if (data.category && data.category !== "all") {
      items = items.filter((p) => p.category === data.category);
    }
    if (data.query) {
      const q = data.query.toLowerCase();
      items = items.filter((p) => p.title.toLowerCase().includes(q));
    }
    return items;
  });

export const getProductById = createServerFn({ method: "GET" })
  .inputValidator((input: { id: string }) => input)
  .handler(async ({ data }): Promise<Product | null> => {
    return getProduct(data.id) ?? null;
  });

function fmt(n: number): string {
  return new Intl.NumberFormat("uz-UZ").format(Math.round(n));
}

function badgeType(badges: ProductBadge[] | undefined): string {
  if (!badges) return "NEW";
  if (badges.includes("premium")) return "PREMIUM";
  if (badges.includes("original")) return "ORIGINAL";
  if (badges.includes("hot")) return "HOT";
  if (badges.includes("sale")) return "SALE";
  return "NEW";
}

/**
 * Admin-only: post a product card to the configured Telegram channel using
 * the required template. Verifies caller via Telegram initData.
 */
export const postProductToChannel = createServerFn({ method: "POST" })
  .inputValidator((input: { initData: string; productId: string }) => {
    if (!input?.initData) throw new Error("initData required");
    if (!input?.productId) throw new Error("productId required");
    return input;
  })
  .handler(async ({ data }) => {
    const token = process.env.TELEGRAM_BOT_TOKEN;
    const channelId = process.env.TELEGRAM_CHANNEL_ID; // e.g. @zoodi_uz or -100...
    if (!token) throw new Error("TELEGRAM_BOT_TOKEN sozlanmagan");
    if (!channelId) throw new Error("TELEGRAM_CHANNEL_ID sozlanmagan");

    // Verify caller is admin
    const { verifyTelegramInitDataValue } = await import("./telegram-auth.server");
    const auth = verifyTelegramInitDataValue(data.initData, token);
    const adminId = Number(process.env.ADMIN_TELEGRAM_ID || ADMIN_TELEGRAM_ID);
    if (!auth.ok || !auth.user || auth.user.id !== adminId) {
      throw new Error("Admin ruxsati yo'q");
    }

    const product = getProduct(data.productId);
    if (!product) throw new Error("Mahsulot topilmadi");

    const type = badgeType(product.badges);
    const sizesLine = product.sizes && product.sizes.length > 0 ? product.sizes.join(", ") : "—";
    const oldPriceLine = product.oldPrice
      ? `~${fmt(product.oldPrice)} so'm~ → ${fmt(product.price)} so'm`
      : `${fmt(product.price)} so'm`;

    const deepLink = `https://t.me/${TELEGRAM_BOT_USERNAME}/${TELEGRAM_MINIAPP_NAME}?startapp=product_${product.id}`;

    const caption =
      `#${type}\n\n` +
      `<b>${product.title}</b>\n\n` +
      `• O'lchamlar: ${sizesLine}\n\n` +
      `${oldPriceLine}`;

    const keyboard = {
      inline_keyboard: [[{ text: "🛒 Havola", url: deepLink }]],
    };

    const photoUrl = product.images[0];

    const res = await fetch(`https://api.telegram.org/bot${token}/sendPhoto`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        chat_id: channelId,
        photo: photoUrl,
        caption,
        parse_mode: "HTML",
        reply_markup: keyboard,
      }),
    });
    const body = await res.json();
    if (!res.ok || !body.ok) {
      throw new Error(`Telegram: ${body.description ?? res.statusText}`);
    }
    return { ok: true, messageId: body.result?.message_id ?? null, deepLink };
  });
