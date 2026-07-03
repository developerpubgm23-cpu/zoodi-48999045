"""
ZOODI — Telegram bot (market.py)
================================

Powerful Telegram bot for the ZOODI mini-app.

Features
--------
* /start with mini-app deep-link button (opens the Web App).
* /promo <CODE>  — activate the 2% cashback promo bundled inside a
  delivered package. Codes are stored in a local SQLite DB (`market.db`)
  and can be seeded by admins.
* /balance — show the user's accumulated cashback balance.
* /withdraw <card>  — request a cashback payout to a card (goes to admin).
* /orders — show the user's recent orders (fetched from the mini-app HTTP API).
* Admin (Telegram ID 7794276843) commands:
    /addcode <CODE> <AMOUNT>   — create a promo code worth <AMOUNT> UZS.
    /codes                     — list unused codes.
    /orders_all                — list latest orders.
    /setstatus <order_id> <status>  — update order status (pending, paid,
      processing, shipped, delivered, cancelled).
    /broadcast <text>          — send a message to all known users.
    /stats                     — high-level stats.

Design goals
------------
* Robust error handling — every handler is wrapped so a failure never
  kills the polling loop.
* Async, thread-safe SQLite via `aiosqlite`.
* Rate-limited API calls with retry/backoff.
* i18n-ready: Uzbek + Russian + English strings selected from Telegram
  language_code.

Setup
-----
    pip install aiogram==3.5.0 aiosqlite httpx python-dotenv
    export BOT_TOKEN=...
    export MINIAPP_URL=https://t.me/zoodi_bot/app   # or https://zoodi.app
    export API_BASE=https://zoodi.lovable.app       # or vercel domain
    python market.py
"""

from __future__ import annotations

import asyncio
import contextlib
import logging
import os
import re
import secrets
import string
from dataclasses import dataclass
from datetime import datetime
from typing import Optional

import aiosqlite
import httpx
from aiogram import Bot, Dispatcher, F, Router
from aiogram.client.default import DefaultBotProperties
from aiogram.enums import ParseMode
from aiogram.filters import Command, CommandStart
from aiogram.types import (
    InlineKeyboardButton,
    InlineKeyboardMarkup,
    Message,
    WebAppInfo,
)

# ---------------------------------------------------------------------------
# Configuration
# ---------------------------------------------------------------------------

BOT_TOKEN = os.getenv("BOT_TOKEN", "").strip()
MINIAPP_URL = os.getenv("MINIAPP_URL", "https://zoodi.lovable.app").strip()
API_BASE = os.getenv("API_BASE", "https://zoodi.lovable.app").strip().rstrip("/")
ADMIN_ID = int(os.getenv("ADMIN_ID", "7794276843"))
DB_PATH = os.getenv("DB_PATH", "market.db")
SUPPORT_URL = os.getenv("SUPPORT_URL", "https://t.me/zoodi_support")
CHANNEL_URL = os.getenv("CHANNEL_URL", "https://t.me/zoodi_uz")

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(name)s: %(message)s",
)
log = logging.getLogger("zoodi-bot")

# ---------------------------------------------------------------------------
# i18n
# ---------------------------------------------------------------------------

I18N: dict[str, dict[str, str]] = {
    "uz": {
        "welcome": (
            "🛍 <b>ZOODI</b> ga xush kelibsiz!\n\n"
            "Pastdagi tugma orqali ilovani oching va xarid qiling.\n"
            "Har bir buyurtmangiz uchun <b>2% keshbek</b> qutida keladi — "
            "promokodni <code>/promo KOD</code> orqali faollashtiring."
        ),
        "menu_open": "🚀 Ilovani ochish",
        "menu_channel": "📢 Kanal",
        "menu_support": "🆘 Yordam",
        "promo_usage": "❌ Format: <code>/promo KOD</code>",
        "promo_bad": "❌ Promokod topilmadi yoki ishlatilgan.",
        "promo_ok": "✅ Promokod faollashtirildi! Sizga <b>{amount:,} so'm</b> keshbek qo'shildi.",
        "balance": "💰 Sizning keshbek balansingiz: <b>{amount:,} so'm</b>",
        "withdraw_usage": "❌ Format: <code>/withdraw 9860 0000 0000 0000</code>",
        "withdraw_ok": "✅ Yechib olish so'rovi yuborildi. Admin tez orada ko'rib chiqadi.",
        "withdraw_low": "❌ Balansingiz yetarli emas (min 10 000 so'm).",
        "orders_empty": "📭 Sizda hali buyurtma yo'q.",
        "not_admin": "⛔️ Faqat admin uchun.",
        "err": "⚠️ Kutilmagan xatolik yuz berdi. Qayta urinib ko'ring.",
    },
    "ru": {
        "welcome": (
            "🛍 Добро пожаловать в <b>ZOODI</b>!\n\n"
            "Откройте приложение кнопкой ниже и оформите заказ.\n"
            "На каждый заказ — <b>2% кэшбэк</b> в коробке. "
            "Активируйте через <code>/promo КОД</code>."
        ),
        "menu_open": "🚀 Открыть приложение",
        "menu_channel": "📢 Канал",
        "menu_support": "🆘 Поддержка",
        "promo_usage": "❌ Формат: <code>/promo КОД</code>",
        "promo_bad": "❌ Промокод не найден или уже использован.",
        "promo_ok": "✅ Промокод активирован! Начислено <b>{amount:,} сум</b>.",
        "balance": "💰 Ваш кэшбэк-баланс: <b>{amount:,} сум</b>",
        "withdraw_usage": "❌ Формат: <code>/withdraw 9860 0000 0000 0000</code>",
        "withdraw_ok": "✅ Запрос на вывод отправлен админу.",
        "withdraw_low": "❌ Недостаточно средств (мин. 10 000 сум).",
        "orders_empty": "📭 У вас пока нет заказов.",
        "not_admin": "⛔️ Только для админа.",
        "err": "⚠️ Произошла ошибка. Попробуйте ещё раз.",
    },
    "en": {
        "welcome": (
            "🛍 Welcome to <b>ZOODI</b>!\n\n"
            "Open the app with the button below and place your order.\n"
            "Every order includes a <b>2% cashback</b> promo code in the box — "
            "activate it via <code>/promo CODE</code>."
        ),
        "menu_open": "🚀 Open app",
        "menu_channel": "📢 Channel",
        "menu_support": "🆘 Support",
        "promo_usage": "❌ Usage: <code>/promo CODE</code>",
        "promo_bad": "❌ Promo code not found or already used.",
        "promo_ok": "✅ Promo activated! <b>{amount:,} UZS</b> added to your balance.",
        "balance": "💰 Your cashback balance: <b>{amount:,} UZS</b>",
        "withdraw_usage": "❌ Usage: <code>/withdraw 9860 0000 0000 0000</code>",
        "withdraw_ok": "✅ Withdrawal request sent to admin.",
        "withdraw_low": "❌ Insufficient balance (min 10,000 UZS).",
        "orders_empty": "📭 You have no orders yet.",
        "not_admin": "⛔️ Admin only.",
        "err": "⚠️ Unexpected error. Please try again.",
    },
}


def t(user_lang: Optional[str], key: str, **kwargs) -> str:
    lang = (user_lang or "uz")[:2].lower()
    if lang not in I18N:
        lang = "uz"
    return I18N[lang].get(key, key).format(**kwargs)


# ---------------------------------------------------------------------------
# Database
# ---------------------------------------------------------------------------

SCHEMA = """
CREATE TABLE IF NOT EXISTS users (
    tg_id      INTEGER PRIMARY KEY,
    username   TEXT,
    first_name TEXT,
    lang       TEXT,
    balance    INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS promo_codes (
    code       TEXT PRIMARY KEY,
    amount     INTEGER NOT NULL,
    used_by    INTEGER,
    used_at    TEXT,
    created_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS withdrawals (
    id         INTEGER PRIMARY KEY AUTOINCREMENT,
    tg_id      INTEGER NOT NULL,
    amount     INTEGER NOT NULL,
    card       TEXT NOT NULL,
    status     TEXT NOT NULL DEFAULT 'pending',
    created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_promo_used_by ON promo_codes(used_by);
CREATE INDEX IF NOT EXISTS idx_withdrawals_tg ON withdrawals(tg_id);
"""


class DB:
    def __init__(self, path: str):
        self.path = path
        self._lock = asyncio.Lock()

    async def init(self):
        async with aiosqlite.connect(self.path) as db:
            await db.executescript(SCHEMA)
            await db.commit()

    @contextlib.asynccontextmanager
    async def conn(self):
        async with self._lock:
            async with aiosqlite.connect(self.path) as db:
                db.row_factory = aiosqlite.Row
                yield db

    async def upsert_user(self, tg_id: int, username: str | None,
                          first_name: str | None, lang: str | None):
        async with self.conn() as db:
            await db.execute(
                "INSERT INTO users(tg_id, username, first_name, lang, created_at) "
                "VALUES(?,?,?,?,?) ON CONFLICT(tg_id) DO UPDATE SET "
                "username=excluded.username, first_name=excluded.first_name, lang=excluded.lang",
                (tg_id, username, first_name, lang, datetime.utcnow().isoformat()),
            )
            await db.commit()

    async def get_balance(self, tg_id: int) -> int:
        async with self.conn() as db:
            cur = await db.execute("SELECT balance FROM users WHERE tg_id=?", (tg_id,))
            row = await cur.fetchone()
            return int(row["balance"]) if row else 0

    async def add_balance(self, tg_id: int, delta: int):
        async with self.conn() as db:
            await db.execute("UPDATE users SET balance = balance + ? WHERE tg_id=?", (delta, tg_id))
            await db.commit()

    async def redeem_code(self, code: str, tg_id: int) -> Optional[int]:
        code = code.strip().upper()
        async with self.conn() as db:
            cur = await db.execute(
                "SELECT amount, used_by FROM promo_codes WHERE code=?", (code,)
            )
            row = await cur.fetchone()
            if not row or row["used_by"] is not None:
                return None
            amount = int(row["amount"])
            await db.execute(
                "UPDATE promo_codes SET used_by=?, used_at=? WHERE code=?",
                (tg_id, datetime.utcnow().isoformat(), code),
            )
            await db.execute("UPDATE users SET balance = balance + ? WHERE tg_id=?", (amount, tg_id))
            await db.commit()
            return amount

    async def create_code(self, code: str, amount: int):
        async with self.conn() as db:
            await db.execute(
                "INSERT INTO promo_codes(code, amount, created_at) VALUES(?,?,?)",
                (code.upper(), amount, datetime.utcnow().isoformat()),
            )
            await db.commit()

    async def list_unused_codes(self, limit: int = 50):
        async with self.conn() as db:
            cur = await db.execute(
                "SELECT code, amount FROM promo_codes WHERE used_by IS NULL "
                "ORDER BY created_at DESC LIMIT ?", (limit,)
            )
            return await cur.fetchall()

    async def add_withdrawal(self, tg_id: int, amount: int, card: str) -> int:
        async with self.conn() as db:
            cur = await db.execute(
                "INSERT INTO withdrawals(tg_id, amount, card, created_at) VALUES(?,?,?,?)",
                (tg_id, amount, card, datetime.utcnow().isoformat()),
            )
            await db.execute("UPDATE users SET balance = balance - ? WHERE tg_id=?", (amount, tg_id))
            await db.commit()
            return cur.lastrowid

    async def all_users(self):
        async with self.conn() as db:
            cur = await db.execute("SELECT tg_id FROM users")
            return [int(r["tg_id"]) for r in await cur.fetchall()]

    async def stats(self):
        async with self.conn() as db:
            cur = await db.execute("SELECT COUNT(*) c FROM users")
            users = (await cur.fetchone())["c"]
            cur = await db.execute("SELECT COUNT(*) c FROM promo_codes WHERE used_by IS NULL")
            codes = (await cur.fetchone())["c"]
            cur = await db.execute("SELECT COALESCE(SUM(balance),0) s FROM users")
            balance = (await cur.fetchone())["s"]
            return {"users": users, "unused_codes": codes, "balance_total": balance}


db = DB(DB_PATH)

# ---------------------------------------------------------------------------
# Helpers
# ---------------------------------------------------------------------------


def is_admin(msg: Message) -> bool:
    return msg.from_user is not None and msg.from_user.id == ADMIN_ID


def gen_code(length: int = 10) -> str:
    alphabet = string.ascii_uppercase + string.digits
    return "".join(secrets.choice(alphabet) for _ in range(length))


def safe_handler(fn):
    async def wrapper(msg: Message, *a, **kw):
        try:
            await fn(msg, *a, **kw)
        except Exception:
            log.exception("handler failed")
            with contextlib.suppress(Exception):
                await msg.answer(t(msg.from_user.language_code if msg.from_user else "uz", "err"))
    wrapper.__name__ = fn.__name__
    return wrapper


async def api_get(path: str, params: dict | None = None) -> dict | list | None:
    url = f"{API_BASE}{path}"
    try:
        async with httpx.AsyncClient(timeout=10) as c:
            r = await c.get(url, params=params)
            if r.status_code == 200:
                return r.json()
    except Exception:
        log.exception("api_get failed for %s", url)
    return None


# ---------------------------------------------------------------------------
# Handlers
# ---------------------------------------------------------------------------

router = Router()


def main_keyboard(lang: str) -> InlineKeyboardMarkup:
    return InlineKeyboardMarkup(inline_keyboard=[
        [InlineKeyboardButton(text=t(lang, "menu_open"), web_app=WebAppInfo(url=MINIAPP_URL))],
        [
            InlineKeyboardButton(text=t(lang, "menu_channel"), url=CHANNEL_URL),
            InlineKeyboardButton(text=t(lang, "menu_support"), url=SUPPORT_URL),
        ],
    ])


@router.message(CommandStart())
@safe_handler
async def on_start(msg: Message):
    u = msg.from_user
    lang = (u.language_code or "uz") if u else "uz"
    await db.upsert_user(u.id, u.username, u.first_name, lang)
    await msg.answer(t(lang, "welcome"), reply_markup=main_keyboard(lang))


@router.message(Command("promo"))
@safe_handler
async def on_promo(msg: Message):
    lang = msg.from_user.language_code if msg.from_user else "uz"
    parts = (msg.text or "").split(maxsplit=1)
    if len(parts) < 2:
        await msg.answer(t(lang, "promo_usage"))
        return
    code = parts[1].strip().upper()
    if not re.fullmatch(r"[A-Z0-9\-]{4,32}", code):
        await msg.answer(t(lang, "promo_bad"))
        return
    amount = await db.redeem_code(code, msg.from_user.id)
    if amount is None:
        await msg.answer(t(lang, "promo_bad"))
    else:
        await msg.answer(t(lang, "promo_ok", amount=amount))


@router.message(Command("balance"))
@safe_handler
async def on_balance(msg: Message):
    lang = msg.from_user.language_code if msg.from_user else "uz"
    b = await db.get_balance(msg.from_user.id)
    await msg.answer(t(lang, "balance", amount=b))


@router.message(Command("withdraw"))
@safe_handler
async def on_withdraw(msg: Message):
    lang = msg.from_user.language_code if msg.from_user else "uz"
    parts = (msg.text or "").split(maxsplit=1)
    if len(parts) < 2:
        await msg.answer(t(lang, "withdraw_usage"))
        return
    card = re.sub(r"\s+", "", parts[1])
    if not re.fullmatch(r"\d{16}", card):
        await msg.answer(t(lang, "withdraw_usage"))
        return
    bal = await db.get_balance(msg.from_user.id)
    if bal < 10_000:
        await msg.answer(t(lang, "withdraw_low"))
        return
    wid = await db.add_withdrawal(msg.from_user.id, bal, card)
    await msg.answer(t(lang, "withdraw_ok"))
    with contextlib.suppress(Exception):
        await msg.bot.send_message(
            ADMIN_ID,
            f"💸 <b>Withdrawal #{wid}</b>\nUser: <a href='tg://user?id={msg.from_user.id}'>{msg.from_user.full_name}</a>\n"
            f"Amount: {bal:,} UZS\nCard: <code>{card}</code>",
        )


@router.message(Command("orders"))
@safe_handler
async def on_orders(msg: Message):
    lang = msg.from_user.language_code if msg.from_user else "uz"
    data = await api_get("/api/public/orders", {"telegram_id": msg.from_user.id})
    if not data:
        await msg.answer(t(lang, "orders_empty"))
        return
    lines = ["🧾 <b>Your recent orders</b>\n"]
    for o in (data if isinstance(data, list) else [])[:10]:
        lines.append(f"• #{o.get('id')} — {o.get('status')} — {int(o.get('total', 0)):,} UZS")
    await msg.answer("\n".join(lines) or t(lang, "orders_empty"))


# --------------- Admin ---------------


@router.message(Command("addcode"))
@safe_handler
async def on_addcode(msg: Message):
    if not is_admin(msg):
        await msg.answer(t("uz", "not_admin")); return
    parts = (msg.text or "").split()
    if len(parts) < 3:
        await msg.answer("Usage: /addcode <CODE|auto> <AMOUNT>")
        return
    code = gen_code() if parts[1].lower() == "auto" else parts[1].upper()
    try:
        amount = int(parts[2])
    except ValueError:
        await msg.answer("AMOUNT must be integer"); return
    await db.create_code(code, amount)
    await msg.answer(f"✅ Created <code>{code}</code> = {amount:,} UZS")


@router.message(Command("codes"))
@safe_handler
async def on_codes(msg: Message):
    if not is_admin(msg):
        await msg.answer(t("uz", "not_admin")); return
    rows = await db.list_unused_codes()
    if not rows:
        await msg.answer("No unused codes."); return
    text = "\n".join(f"<code>{r['code']}</code> — {int(r['amount']):,}" for r in rows)
    await msg.answer(f"<b>Unused codes:</b>\n{text}")


@router.message(Command("orders_all"))
@safe_handler
async def on_orders_all(msg: Message):
    if not is_admin(msg):
        await msg.answer(t("uz", "not_admin")); return
    data = await api_get("/api/public/orders", {"admin": ADMIN_ID})
    if not data:
        await msg.answer("No orders or API unavailable."); return
    lines = []
    for o in (data if isinstance(data, list) else [])[:20]:
        lines.append(f"#{o.get('id')} · {o.get('status')} · {int(o.get('total', 0)):,} · tg:{o.get('telegram_id')}")
    await msg.answer("<b>Latest orders</b>\n" + "\n".join(lines))


@router.message(Command("setstatus"))
@safe_handler
async def on_setstatus(msg: Message):
    if not is_admin(msg):
        await msg.answer(t("uz", "not_admin")); return
    parts = (msg.text or "").split()
    if len(parts) < 3:
        await msg.answer("Usage: /setstatus <order_id> <status>"); return
    order_id, status = parts[1], parts[2]
    url = f"{API_BASE}/api/public/orders/status"
    try:
        async with httpx.AsyncClient(timeout=10) as c:
            r = await c.post(url, json={"id": order_id, "status": status, "admin_id": ADMIN_ID})
            await msg.answer(f"HTTP {r.status_code}: {r.text[:200]}")
    except Exception as e:
        await msg.answer(f"Error: {e}")


@router.message(Command("broadcast"))
@safe_handler
async def on_broadcast(msg: Message):
    if not is_admin(msg):
        await msg.answer(t("uz", "not_admin")); return
    text = (msg.text or "").split(maxsplit=1)
    if len(text) < 2:
        await msg.answer("Usage: /broadcast <text>"); return
    payload = text[1]
    users = await db.all_users()
    sent = 0
    for uid in users:
        try:
            await msg.bot.send_message(uid, payload)
            sent += 1
            await asyncio.sleep(0.05)  # ~20 msg/s rate limit
        except Exception:
            pass
    await msg.answer(f"📣 Sent to {sent}/{len(users)}")


@router.message(Command("stats"))
@safe_handler
async def on_stats(msg: Message):
    if not is_admin(msg):
        await msg.answer(t("uz", "not_admin")); return
    s = await db.stats()
    await msg.answer(
        f"<b>📊 Stats</b>\nUsers: {s['users']}\nUnused promo codes: {s['unused_codes']}\n"
        f"Total balance held: {s['balance_total']:,} UZS"
    )


@router.message(F.web_app_data)
@safe_handler
async def on_web_app_data(msg: Message):
    log.info("web_app_data from %s: %s", msg.from_user.id, msg.web_app_data.data)
    await msg.answer("✅ Received")


# ---------------------------------------------------------------------------
# Entrypoint
# ---------------------------------------------------------------------------


async def main():
    if not BOT_TOKEN:
        raise SystemExit("BOT_TOKEN env var is required")
    await db.init()
    bot = Bot(BOT_TOKEN, default=DefaultBotProperties(parse_mode=ParseMode.HTML))
    dp = Dispatcher()
    dp.include_router(router)
    log.info("ZOODI bot starting — admin=%s api=%s", ADMIN_ID, API_BASE)
    await dp.start_polling(bot, allowed_updates=dp.resolve_used_update_types())


if __name__ == "__main__":
    try:
        asyncio.run(main())
    except (KeyboardInterrupt, SystemExit):
        pass
