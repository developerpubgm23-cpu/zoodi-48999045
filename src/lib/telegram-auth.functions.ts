import { createServerFn } from "@tanstack/react-start";
import { createHmac } from "crypto";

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

    const params = new URLSearchParams(data.initData);
    const hash = params.get("hash");
    if (!hash) return { ok: false, reason: "no_hash" } as const;
    params.delete("hash");

    const dataCheckString = Array.from(params.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([k, v]) => `${k}=${v}`)
      .join("\n");

    const secret = createHmac("sha256", "WebAppData").update(botToken).digest();
    const calc = createHmac("sha256", secret).update(dataCheckString).digest("hex");

    if (calc !== hash) return { ok: false, reason: "bad_hash" } as const;

    const userRaw = params.get("user");
    let user: { id: number; username?: string; first_name?: string } | null = null;
    if (userRaw) {
      try {
        user = JSON.parse(userRaw);
      } catch {
        /* ignore */
      }
    }
    const adminId = Number(process.env.ADMIN_TELEGRAM_ID || 0);
    return {
      ok: true,
      user,
      isAdmin: !!user && user.id === adminId,
    } as const;
  });
