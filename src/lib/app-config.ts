export const ADMIN_TELEGRAM_ID = 7794276843;

/** Telegram bot username (without @) for mini-app deep-links. */
export const TELEGRAM_BOT_USERNAME = "zoodi_marketbot";
/** Mini-app short name registered in BotFather (e.g. /newapp). */
export const TELEGRAM_MINIAPP_NAME = "zoodi";

export function productMiniAppUrl(productId: string): string {
  return `https://t.me/${TELEGRAM_BOT_USERNAME}/${TELEGRAM_MINIAPP_NAME}?startapp=product_${productId}`;
}

