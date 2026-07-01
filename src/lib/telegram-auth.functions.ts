import { createServerFn } from "@tanstack/react-start";
import { ADMIN_TELEGRAM_ID } from "./app-config";

// Validates Telegram Mini-App initData signature.
// https://core.telegram.org/bots/webapps#validating-data-received-via-the-mini-app
export const verifyTelegramInitData = createServerFn({ method: "POST" })
  .inputValidator((input: { initData: string }) => {
    if (!input || typeof input.initData !== "string")
      throw new Error("initData required");
    return input;
  })
  .handler(async ({ data }) => {
    const botToken = process.env.TELEGRAM_BOT_TOKEN;
    if (!botToken) throw new Error("TELEGRAM_BOT_TOKEN missing");
    const { verifyTelegramInitDataValue } = await import("./telegram-auth.server");
    const result = verifyTelegramInitDataValue(data.initData, botToken);
    if (!result.ok) return result;
    const adminId = Number(process.env.ADMIN_TELEGRAM_ID || ADMIN_TELEGRAM_ID);
    return {
      ok: true,
      user: result.user,
      isAdmin: !!result.user && result.user.id === adminId,
    } as const;
  });
