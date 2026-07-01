import { createHmac, timingSafeEqual } from "crypto";

export interface VerifiedTelegramUser {
  id: number;
  first_name?: string;
  last_name?: string;
  username?: string;
  photo_url?: string;
  language_code?: string;
}

export type TelegramVerifyResult =
  | { ok: true; user: VerifiedTelegramUser | null }
  | { ok: false; reason: string };

export function verifyTelegramInitDataValue(
  initData: string,
  botToken: string,
  maxAgeSeconds = 86400,
): TelegramVerifyResult {
  if (!initData) return { ok: false, reason: "no_init_data" };
  if (!botToken) return { ok: false, reason: "no_bot_token" };

  const params = new URLSearchParams(initData);
  const hash = params.get("hash");
  if (!hash) return { ok: false, reason: "no_hash" };
  params.delete("hash");

  const authDate = Number(params.get("auth_date") || 0);
  if (authDate && Date.now() / 1000 - authDate > maxAgeSeconds) {
    return { ok: false, reason: "expired" };
  }

  const dataCheckString = Array.from(params.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([key, value]) => `${key}=${value}`)
    .join("\n");

  const secret = createHmac("sha256", "WebAppData").update(botToken).digest();
  const calculated = createHmac("sha256", secret).update(dataCheckString).digest("hex");

  const hashBuffer = Buffer.from(hash, "hex");
  const calculatedBuffer = Buffer.from(calculated, "hex");
  if (hashBuffer.length !== calculatedBuffer.length || !timingSafeEqual(hashBuffer, calculatedBuffer)) {
    return { ok: false, reason: "bad_hash" };
  }

  const rawUser = params.get("user");
  if (!rawUser) return { ok: true, user: null };

  try {
    return { ok: true, user: JSON.parse(rawUser) as VerifiedTelegramUser };
  } catch {
    return { ok: false, reason: "bad_user" };
  }
}
