import asyncio
import logging
import sqlite3
import os
from datetime import datetime

try:
    from dotenv import load_dotenv
    load_dotenv()
except ImportError:
    pass

from aiogram import Bot, Dispatcher, types, F
from aiogram.filters import CommandStart, Command
from aiogram.types import Message, CallbackQuery, KeyboardButton, ReplyKeyboardMarkup, InlineKeyboardButton, InlineKeyboardMarkup, WebAppInfo
from aiogram.utils.keyboard import ReplyKeyboardBuilder, InlineKeyboardBuilder
from aiogram.fsm.context import FSMContext
from aiogram.fsm.state import State, StatesGroup
from aiogram.client.default import DefaultBotProperties

logging.basicConfig(
    format="%(asctime)s - %(name)s - %(levelname)s - %(message)s", level=logging.INFO
)
logger = logging.getLogger(__name__)

HELLO_EMOJI_ID = 5418298958428527841
SHOP_EMOJI_ID = 5938274774756103272
CORRECT_EMOJI_ID = 5231319653141194436
BOX_EMOJI_ID = 5350419942367832294
DOKON_EMOJI_ID = 5938274774756103272
BUYURTMANI_TEKSHIRISH_EMOJI_ID = 5864114012542736772
SAVATCHA_EMOJI_ID = 4960766907113276588
PROFIL_EMOJI_ID = 5258011929993026890
ADMIN_PANEL_EMOJI_ID = 5816436147525522455

BOT_TOKEN = os.getenv("BOT_TOKEN", "8794791444:AAF-VGqHA9Aw4_nlXd4HIKYj9HGb8F_geIs")
ADMIN_PASSCODE = os.getenv("ADMIN_PASSCODE", "zoodiadmin2026")
DATABASE_NAME = os.getenv("DATABASE_NAME", "marketplace.db")
SITE_URL = "https://t.me/zoodimarket_bot/startapp"

if BOT_TOKEN == "8794791444:AAF-VGqHA9Aw4_nlXd4HIKYj9HGb8F_geIs":
    logger.warning(
        "BOT_TOKEN .env faylidan emas, kod ichidagi standart qiymatdan olinmoqda. "
        "Bu token allaqachon oshkor bo'lgan - @BotFather orqali uni DARHOL bekor qiling "
        "(/revoke) va yangisini .env fayliga qo'ying!"
    )

bot = Bot(token=BOT_TOKEN, default=DefaultBotProperties(parse_mode="HTML"))
dp = Dispatcher()

def get_db_connection():
    return sqlite3.connect(DATABASE_NAME)

def init_db():
    conn = get_db_connection()
    c = conn.cursor()
    
    c.execute("""
    CREATE TABLE IF NOT EXISTS users (
        user_id INTEGER PRIMARY KEY,
        username TEXT,
        first_name TEXT,
        is_admin INTEGER DEFAULT 0,
        joined_at TEXT
    )
    """)
    
    c.execute("""
    CREATE TABLE IF NOT EXISTS products (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        price INTEGER NOT NULL,
        category TEXT NOT NULL,
        image TEXT,
        description TEXT,
        is_active INTEGER DEFAULT 1
    )
    """)
    
    c.execute("""
    CREATE TABLE IF NOT EXISTS orders (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER,
        full_name TEXT,
        phone TEXT,
        address TEXT,
        courier TEXT,
        payment_method TEXT,
        promo_code TEXT,
        discount INTEGER,
        delivery_fee INTEGER,
        amount INTEGER,
        status TEXT DEFAULT 'PENDING_PAYMENT',
        created_at TEXT
    )
    """)
    
    c.execute("""
    CREATE TABLE IF NOT EXISTS order_items (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        order_id INTEGER,
        product_id INTEGER,
        qty INTEGER,
        price INTEGER,
        FOREIGN KEY(order_id) REFERENCES orders(id),
        FOREIGN KEY(product_id) REFERENCES products(id)
    )
    """)
    
    c.execute("""
    CREATE TABLE IF NOT EXISTS cart (
        user_id INTEGER,
        product_id INTEGER,
        qty INTEGER,
        PRIMARY KEY (user_id, product_id),
        FOREIGN KEY(product_id) REFERENCES products(id)
    )
    """)
    
    c.execute("SELECT COUNT(*) FROM products")
    if c.fetchone()[0] == 0:
        default_products = [
            ("iPhone 13 Pro", 8736937, "📱 Telefonlar", "https://images.uzum.uz/d5tr04vqkmamvfqrdeag/original.jpg", "Premium Apple smartfoni, ajoyib uchlik kameralar tizimi va yuqori ishlash samaradorligi."),
            ("iPhone 17 Pro 1TB", 17621010, "📱 Telefonlar", "https://images.uzum.uz/d8f9pqk9g1ktqmlr2ef0/original.jpg", "Eng so'nggi va eng kuchli Apple smartfoni, mislsiz 1TB xotira sig'imi bilan."),
            ("OZCT 17 Max", 2970000, "🎧 Aksessuarlar", "https://images.uzum.uz/d5scfmniub393sddps10/original.jpg", "Yuqori sifatli simsiz quloqchin, chuqur bas va faol shovqinni tozalash (ANC) funksiyasi."),
            ("AirPods Pro 2", 52380, "🎧 Aksessuarlar", "https://images.uzum.uz/d68nij575tf1bsrpf210/original.jpg", "Qulay va kristalldek toza ovoz beruvchi simsiz quloqchin, kundalik faol hayot uchun.")
        ]
        c.executemany("""
        INSERT INTO products (name, price, category, image, description)
        VALUES (?, ?, ?, ?, ?)
        """, default_products)
        logger.info("Database successfully seeded with default products.")
        
    conn.commit()
    conn.close()

def register_user(user_id, username, first_name):
    conn = get_db_connection()
    c = conn.cursor()
    c.execute("SELECT is_admin FROM users WHERE user_id = ?", (user_id,))
    res = c.fetchone()
    if not res:
        c.execute("INSERT INTO users (user_id, username, first_name, joined_at) VALUES (?, ?, ?, ?)",
                  (user_id, username, first_name, datetime.now().isoformat()))
        
        mock_orders = [
            (user_id, first_name, "+998901234567", "Toshkent sh., Chilonzor d., 4-uy", "BTS", "click", "ZOODI20", 1747387, 0, 6989550, "PENDING_PAYMENT", datetime.now().isoformat()),
            (user_id, first_name, "+998901234567", "Toshkent sh., Chilonzor d., 4-uy", "UZPOST", "humo", "", 0, 17000, 69380, "PAID", datetime.now().isoformat())
        ]
        c.executemany("""
            INSERT INTO orders (user_id, full_name, phone, address, courier, payment_method, promo_code, discount, delivery_fee, amount, status, created_at)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        """, mock_orders)
        
        c.execute("SELECT id FROM orders WHERE user_id = ? ORDER BY id ASC", (user_id,))
        order_ids = [r[0] for r in c.fetchall()]
        
        if len(order_ids) >= 2:
            c.execute("INSERT INTO order_items (order_id, product_id, qty, price) VALUES (?, 1, 1, 8736937)", (order_ids[0],))
            c.execute("INSERT INTO order_items (order_id, product_id, qty, price) VALUES (?, 4, 1, 52380)", (order_ids[1],))
                  
        conn.commit()
    conn.close()

def is_user_admin(user_id):
    conn = get_db_connection()
    c = conn.cursor()
    c.execute("SELECT is_admin FROM users WHERE user_id = ?", (user_id,))
    res = c.fetchone()
    conn.close()
    return True if res and res[0] == 1 else False

def make_user_admin(user_id):
    conn = get_db_connection()
    c = conn.cursor()
    c.execute("UPDATE users SET is_admin = 1 WHERE user_id = ?", (user_id,))
    conn.commit()
    conn.close()

def get_all_categories():
    conn = get_db_connection()
    c = conn.cursor()
    c.execute("SELECT DISTINCT category FROM products WHERE is_active = 1")
    categories = [r[0] for r in c.fetchall()]
    conn.close()
    return categories

def get_products_by_category(category):
    conn = get_db_connection()
    c = conn.cursor()
    c.execute("SELECT id, name, price, image, description FROM products WHERE category = ? AND is_active = 1", (category,))
    products = c.fetchall()
    conn.close()
    return products

def get_product_by_id(product_id):
    conn = get_db_connection()
    c = conn.cursor()
    c.execute("SELECT id, name, price, category, image, description, is_active FROM products WHERE id = ?", (product_id,))
    prod = c.fetchone()
    conn.close()
    return prod

def add_to_cart(user_id, product_id, qty=1):
    conn = get_db_connection()
    c = conn.cursor()
    c.execute("SELECT qty FROM cart WHERE user_id = ? AND product_id = ?", (user_id, product_id))
    res = c.fetchone()
    if res:
        c.execute("UPDATE cart SET qty = qty + ? WHERE user_id = ? AND product_id = ?", (qty, user_id, product_id))
    else:
        c.execute("INSERT INTO cart (user_id, product_id, qty) VALUES (?, ?, ?)", (user_id, product_id, qty))
    conn.commit()
    conn.close()

def get_cart(user_id):
    conn = get_db_connection()
    c = conn.cursor()
    c.execute("""
        SELECT c.product_id, p.name, p.price, c.qty 
        FROM cart c 
        JOIN products p ON c.product_id = p.id 
        WHERE c.user_id = ?
    """, (user_id,))
    cart_items = c.fetchall()
    conn.close()
    return cart_items

def update_cart_qty(user_id, product_id, qty):
    conn = get_db_connection()
    c = conn.cursor()
    if qty <= 0:
        c.execute("DELETE FROM cart WHERE user_id = ? AND product_id = ?", (user_id, product_id))
    else:
        c.execute("UPDATE cart SET qty = ? WHERE user_id = ? AND product_id = ?", (qty, user_id, product_id))
    conn.commit()
    conn.close()

def remove_from_cart(user_id, product_id):
    conn = get_db_connection()
    c = conn.cursor()
    c.execute("DELETE FROM cart WHERE user_id = ? AND product_id = ?", (user_id, product_id))
    conn.commit()
    conn.close()

def clear_cart(user_id):
    conn = get_db_connection()
    c = conn.cursor()
    c.execute("DELETE FROM cart WHERE user_id = ?", (user_id,))
    conn.commit()
    conn.close()

def calculate_order_summary(cart_items, courier, promo_code):
    subtotal = sum(item[2] * item[3] for item in cart_items)
    
    delivery_fee = 0
    if courier == 'BTS':
        delivery_fee = 0 if subtotal >= 1000000 else 25000
    elif courier == 'UZPOST':
        delivery_fee = 0 if subtotal >= 500000 else (15000 + 1000 * len(cart_items))
        
    discount = 0
    code = (promo_code or "").upper().strip()
    if code == 'ZOODI20':
        discount = int(subtotal * 0.20)
    elif code == 'BEPUL26' and subtotal >= 500000:
        discount = 100000
    elif code == 'TEKSHIR':
        delivery_fee = 0
        
    amount = max(0, subtotal - discount + delivery_fee)
    return subtotal, discount, delivery_fee, amount

def create_order(user_id, full_name, phone, address, courier, payment_method, promo_code, discount, delivery_fee, amount, items):
    conn = get_db_connection()
    c = conn.cursor()
    created_at = datetime.now().isoformat()
    c.execute("""
        INSERT INTO orders (user_id, full_name, phone, address, courier, payment_method, promo_code, discount, delivery_fee, amount, status, created_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'PENDING_PAYMENT', ?)
    """, (user_id, full_name, phone, address, courier, payment_method, promo_code, discount, delivery_fee, amount, created_at))
    order_id = c.lastrowid
    
    for product_id, qty, price in items:
        c.execute("""
            INSERT INTO order_items (order_id, product_id, qty, price)
            VALUES (?, ?, ?, ?)
        """, (order_id, product_id, qty, price))
        
    conn.commit()
    conn.close()
    return order_id

def get_user_orders(user_id):
    conn = get_db_connection()
    c = conn.cursor()
    c.execute("SELECT id, amount, status, created_at FROM orders WHERE user_id = ? ORDER BY id DESC", (user_id,))
    orders = c.fetchall()
    conn.close()
    return orders

def get_order_details(order_id):
    conn = get_db_connection()
    c = conn.cursor()
    c.execute("""
        SELECT id, user_id, full_name, phone, address, courier, payment_method, promo_code, discount, delivery_fee, amount, status, created_at
        FROM orders WHERE id = ?
    """, (order_id,))
    order = c.fetchone()
    
    items = []
    if order:
        c.execute("""
            SELECT oi.product_id, p.name, oi.qty, oi.price 
            FROM order_items oi
            JOIN products p ON oi.product_id = p.id
            WHERE oi.order_id = ?
        """, (order_id,))
        items = c.fetchall()
    conn.close()
    return order, items

def update_order_status(order_id, status):
    conn = get_db_connection()
    c = conn.cursor()
    c.execute("UPDATE orders SET status = ? WHERE id = ?", (status, order_id))
    conn.commit()
    conn.close()

def get_all_orders(limit=15):
    conn = get_db_connection()
    c = conn.cursor()
    c.execute("SELECT id, full_name, amount, status, created_at FROM orders ORDER BY id DESC LIMIT ?", (limit,))
    orders = c.fetchall()
    conn.close()
    return orders

def get_stats():
    conn = get_db_connection()
    c = conn.cursor()
    c.execute("SELECT COUNT(*) FROM users")
    total_users = c.fetchone()[0]
    
    c.execute("SELECT COUNT(*) FROM orders")
    total_orders = c.fetchone()[0]
    
    c.execute("SELECT SUM(amount) FROM orders WHERE status != 'CANCELLED'")
    total_rev = c.fetchone()[0] or 0
    
    c.execute("SELECT COUNT(*) FROM orders WHERE status = 'PENDING_PAYMENT'")
    pending_orders = c.fetchone()[0]
    
    conn.close()
    return total_users, total_orders, total_rev, pending_orders

def get_all_users():
    conn = get_db_connection()
    c = conn.cursor()
    c.execute("SELECT user_id FROM users")
    users = [r[0] for r in c.fetchall()]
    conn.close()
    return users

def get_all_admin_ids():
    conn = get_db_connection()
    c = conn.cursor()
    c.execute("SELECT user_id FROM users WHERE is_admin = 1")
    admins = [r[0] for r in c.fetchall()]
    conn.close()
    return admins

def add_product(name, price, category, image=None, description=None):
    conn = get_db_connection()
    c = conn.cursor()
    c.execute("INSERT INTO products (name, price, category, image, description) VALUES (?, ?, ?, ?, ?)",
              (name, price, category, image, description))
    conn.commit()
    conn.close()

def delete_product(product_id):
    conn = get_db_connection()
    c = conn.cursor()
    c.execute("UPDATE products SET is_active = 0 WHERE id = ?", (product_id,))
    conn.commit()
    conn.close()


class CheckoutStates(StatesGroup):
    waiting_for_name = State()
    waiting_for_phone = State()
    waiting_for_address = State()
    waiting_for_courier = State()
    waiting_for_payment = State()
    waiting_for_promo = State()
    waiting_for_confirm = State()

class AddProductStates(StatesGroup):
    waiting_for_category = State()
    waiting_for_name = State()
    waiting_for_price = State()
    waiting_for_image = State()
    waiting_for_desc = State()

class BroadcastStates(StatesGroup):
    waiting_for_message = State()

class OrderLookupStates(StatesGroup):
    waiting_for_order_id = State()


def admin_inline_keyboard():
    builder = InlineKeyboardBuilder()
    builder.row(
        InlineKeyboardButton(text="📊 Statistika", callback_data="admin_stats"),
        InlineKeyboardButton(text="📦 Buyurtmalar", callback_data="admin_orders")
    )
    builder.row(
        InlineKeyboardButton(text="🛍️ Mahsulotlar", callback_data="admin_products"),
        InlineKeyboardButton(text="📢 Reklama jo'natish", callback_data="admin_broadcast")
    )
    builder.row(
        InlineKeyboardButton(text="⬅️ Bosh menuga", callback_data="back_to_main")
    )
    return builder.as_markup()


def get_welcome_content(first_name):
    text = (
        f'<tg-emoji emoji-id="{HELLO_EMOJI_ID}">👋</tg-emoji> '
        f'Assalomu Alaykum, <b>{first_name}!</b>\n\n'
        f'🛍️ <b>ZOODI</b> — HUMO va UZCARD bilan\n'
        f'xalqaro tovarlarni buyurtma qilishning\n'
        f'eng qulay usuli!\n\n'
        f'✅ Xorijiy kartasiz xarid qiling\n'
        f'✅ Toshkent + barcha viloyatlarga yetkazamiz\n'
        f'✅ Tovar kelgach to\'lash imkoniyati\n\n'
        f'📦 Tanlang \u2192 HUMO/UZCARD bilan to\'lang \u2192 Qabul qiling'
    )
    return text

def main_inline_keyboard(is_admin=False):
    builder = InlineKeyboardBuilder()
    builder.row(
        InlineKeyboardButton(text="🌐 ZOODIni ochish", url=SITE_URL)
    )
    builder.row(
        InlineKeyboardButton(text="🛍️ Do'kon", callback_data="main_shop"),
        InlineKeyboardButton(text="🔍 Buyurtmani tekshirish", callback_data="main_check_order")
    )
    builder.row(
        InlineKeyboardButton(text="🛒 Savat", callback_data="main_cart"),
        InlineKeyboardButton(text="👤 Profil", callback_data="main_profile")
    )
    if is_admin:
        builder.row(InlineKeyboardButton(text="⚙️ Admin Panel", callback_data="admin_home"))
    return builder.as_markup()

@dp.message(CommandStart())
async def send_welcome(message: Message):
    user_id = message.from_user.id
    first_name = message.from_user.first_name
    username = message.from_user.username or ""
    
    register_user(user_id, username, first_name)
    is_admin = is_user_admin(user_id)
    
    await message.answer(
        get_welcome_content(first_name),
        reply_markup=main_inline_keyboard(is_admin)
    )

@dp.callback_query(F.data == "main_direct_order")
async def main_direct_order_handler(callback: CallbackQuery):
    await callback.answer("Soon...", show_alert=True)

@dp.callback_query(F.data == "main_shop")
async def main_shop_handler(callback: CallbackQuery):
    categories = get_all_categories()
    if not categories:
        await callback.answer("Hozircha mahsulotlar yo'q 😔", show_alert=True)
        return
    builder = InlineKeyboardBuilder()
    for cat in categories:
        builder.row(InlineKeyboardButton(text=cat, callback_data=f"cat_{cat}"))
    builder.row(InlineKeyboardButton(text="⬅️ Bosh menuga qaytish", callback_data="back_to_main"))
    try:
        await callback.message.edit_text("🛍️ <b>Turkumlardan birini tanlang:</b>", reply_markup=builder.as_markup())
    except Exception:
        await callback.message.delete()
        await callback.message.answer("🛍️ <b>Turkumlardan birini tanlang:</b>", reply_markup=builder.as_markup())
    await callback.answer()

@dp.callback_query(F.data.startswith("cat_"))
async def show_category_products(callback: CallbackQuery):
    category = callback.data[4:]
    products = get_products_by_category(category)
    if not products:
        await callback.answer("Bu turkumda mahsulotlar topilmadi 😔", show_alert=True)
        return

    text = f"🛍️ <b>{category}</b>\n\nMahsulotni tanlang:"
    builder = InlineKeyboardBuilder()
    for pid, name, price, image, description in products:
        builder.row(InlineKeyboardButton(text=f"{name} — {price:,} UZS", callback_data=f"prod_{pid}"))
    builder.row(InlineKeyboardButton(text="⬅️ Turkumlarga qaytish", callback_data="main_shop"))

    try:
        await callback.message.edit_text(text, reply_markup=builder.as_markup())
    except Exception:
        await callback.message.delete()
        await callback.message.answer(text, reply_markup=builder.as_markup())
    await callback.answer()

@dp.callback_query(F.data.startswith("prod_"))
async def show_product_detail(callback: CallbackQuery):
    product_id = int(callback.data.split("_")[1])
    prod = get_product_by_id(product_id)
    if not prod or not prod[6]:
        await callback.answer("Mahsulot topilmadi yoki mavjud emas 😔", show_alert=True)
        return

    pid, name, price, category, image, description, is_active = prod
    text = f"<b>{name}</b>\n\n{description or ''}\n\n💰 Narxi: <b>{price:,} UZS</b>"

    builder = InlineKeyboardBuilder()
    builder.row(InlineKeyboardButton(text="🛒 Savatga qo'shish", callback_data=f"addcart_{pid}"))
    builder.row(InlineKeyboardButton(text="⬅️ Orqaga", callback_data=f"cat_{category}"))

    await callback.message.delete()
    if image:
        try:
            await callback.message.answer_photo(photo=image, caption=text, reply_markup=builder.as_markup())
        except Exception:
            await callback.message.answer(text, reply_markup=builder.as_markup())
    else:
        await callback.message.answer(text, reply_markup=builder.as_markup())
    await callback.answer()

@dp.callback_query(F.data.startswith("addcart_"))
async def add_to_cart_cb(callback: CallbackQuery):
    product_id = int(callback.data.split("_")[1])
    prod = get_product_by_id(product_id)
    if not prod or not prod[6]:
        await callback.answer("Mahsulot topilmadi 😔", show_alert=True)
        return
    add_to_cart(callback.from_user.id, product_id, 1)
    await callback.answer(f"✅ {prod[1]} savatga qo'shildi!")

@dp.callback_query(F.data == "noop")
async def noop_cb(callback: CallbackQuery):
    await callback.answer()

async def render_cart(callback: CallbackQuery):
    user_id = callback.from_user.id
    items = get_cart(user_id)

    if not items:
        builder = InlineKeyboardBuilder()
        builder.row(InlineKeyboardButton(text="🛍️ Do'konga o'tish", callback_data="main_shop"))
        builder.row(InlineKeyboardButton(text="⬅️ Bosh menuga", callback_data="back_to_main"))
        text = "🛒 Savatingiz hozircha bo'sh."
        try:
            await callback.message.edit_text(text, reply_markup=builder.as_markup())
        except Exception:
            await callback.message.delete()
            await callback.message.answer(text, reply_markup=builder.as_markup())
        await callback.answer()
        return

    text = "🛒 <b>Savatingiz:</b>\n\n"
    subtotal = 0
    builder = InlineKeyboardBuilder()
    for pid, name, price, qty in items:
        line_total = price * qty
        subtotal += line_total
        text += f"▪️ <b>{name}</b>\n   {price:,} UZS × {qty} = {line_total:,} UZS\n\n"
        builder.row(
            InlineKeyboardButton(text="➖", callback_data=f"cartdec_{pid}"),
            InlineKeyboardButton(text=f"{qty} dona", callback_data="noop"),
            InlineKeyboardButton(text="➕", callback_data=f"cartinc_{pid}"),
            InlineKeyboardButton(text="🗑", callback_data=f"cartdel_{pid}")
        )
    text += f"💰 <b>Jami: {subtotal:,} UZS</b>\n\n<i>Yetkazish narxi va chegirmalar keyingi bosqichda hisoblanadi.</i>"

    builder.row(InlineKeyboardButton(text="✅ Rasmiylashtirish", callback_data="checkout_start"))
    builder.row(InlineKeyboardButton(text="🗑 Savatni tozalash", callback_data="cart_clear"))
    builder.row(InlineKeyboardButton(text="⬅️ Bosh menuga", callback_data="back_to_main"))

    try:
        await callback.message.edit_text(text, reply_markup=builder.as_markup())
    except Exception:
        await callback.message.delete()
        await callback.message.answer(text, reply_markup=builder.as_markup())
    await callback.answer()

@dp.callback_query(F.data == "main_cart")
async def show_cart_handler(callback: CallbackQuery):
    await render_cart(callback)

@dp.callback_query(F.data.startswith("cartinc_"))
async def cart_inc(callback: CallbackQuery):
    pid = int(callback.data.split("_")[1])
    current = dict((i[0], i[3]) for i in get_cart(callback.from_user.id))
    update_cart_qty(callback.from_user.id, pid, current.get(pid, 0) + 1)
    await render_cart(callback)

@dp.callback_query(F.data.startswith("cartdec_"))
async def cart_dec(callback: CallbackQuery):
    pid = int(callback.data.split("_")[1])
    current = dict((i[0], i[3]) for i in get_cart(callback.from_user.id))
    update_cart_qty(callback.from_user.id, pid, current.get(pid, 0) - 1)
    await render_cart(callback)

@dp.callback_query(F.data.startswith("cartdel_"))
async def cart_del(callback: CallbackQuery):
    pid = int(callback.data.split("_")[1])
    remove_from_cart(callback.from_user.id, pid)
    await callback.answer("O'chirildi 🗑")
    await render_cart(callback)

@dp.callback_query(F.data == "cart_clear")
async def cart_clear_cb(callback: CallbackQuery):
    clear_cart(callback.from_user.id)
    await callback.answer("Savat tozalandi 🗑")
    await render_cart(callback)

@dp.callback_query(F.data == "checkout_start")
async def checkout_start(callback: CallbackQuery, state: FSMContext):
    items = get_cart(callback.from_user.id)
    if not items:
        await callback.answer("Savatingiz bo'sh!", show_alert=True)
        return
    await state.set_state(CheckoutStates.waiting_for_name)
    await callback.message.delete()
    await callback.message.answer("📝 Buyurtma uchun to'liq ismingizni kiriting:\n\n<i>Bekor qilish uchun /cancel deb yozing.</i>")
    await callback.answer()

@dp.message(CheckoutStates.waiting_for_name)
async def checkout_name(message: Message, state: FSMContext):
    name = message.text.strip()
    if len(name) < 2:
        await message.answer("❌ Ismingizni to'liqroq kiriting:")
        return
    await state.update_data(full_name=name)
    await state.set_state(CheckoutStates.waiting_for_phone)

    builder = ReplyKeyboardBuilder()
    builder.row(KeyboardButton(text="📞 Telefon raqamni yuborish", request_contact=True))
    await message.answer(
        "📞 Telefon raqamingizni kiriting (masalan: +998901234567) yoki tugma orqali yuboring:",
        reply_markup=builder.as_markup(resize_keyboard=True)
    )

@dp.message(CheckoutStates.waiting_for_phone)
async def checkout_phone(message: Message, state: FSMContext):
    phone = message.contact.phone_number if message.contact else message.text.strip()
    await state.update_data(phone=phone)
    await state.set_state(CheckoutStates.waiting_for_address)
    await message.answer(
        "📍 Yetkazib berish manzilingizni to'liq kiriting (shahar, tuman, ko'cha, uy):",
        reply_markup=types.ReplyKeyboardRemove()
    )

@dp.message(CheckoutStates.waiting_for_address)
async def checkout_address(message: Message, state: FSMContext):
    address = message.text.strip()
    if len(address) < 5:
        await message.answer("❌ Manzilni to'liqroq kiriting:")
        return
    await state.update_data(address=address)
    await state.set_state(CheckoutStates.waiting_for_courier)

    builder = InlineKeyboardBuilder()
    builder.row(InlineKeyboardButton(text="🚚 BTS Kuryer", callback_data="courier_BTS"))
    builder.row(InlineKeyboardButton(text="📮 UzPost", callback_data="courier_UZPOST"))
    await message.answer("🚚 Yetkazib berish usulini tanlang:", reply_markup=builder.as_markup())

@dp.callback_query(CheckoutStates.waiting_for_courier, F.data.startswith("courier_"))
async def checkout_courier(callback: CallbackQuery, state: FSMContext):
    courier = callback.data.split("_")[1]
    await state.update_data(courier=courier)
    await state.set_state(CheckoutStates.waiting_for_payment)

    builder = InlineKeyboardBuilder()
    builder.row(
        InlineKeyboardButton(text="💳 Click", callback_data="pay_click"),
        InlineKeyboardButton(text="💳 Payme", callback_data="pay_payme")
    )
    builder.row(
        InlineKeyboardButton(text="💳 Humo/Uzcard", callback_data="pay_humo"),
        InlineKeyboardButton(text="💵 Naqd pul", callback_data="pay_cash")
    )
    await callback.message.edit_text("💳 To'lov usulini tanlang:", reply_markup=builder.as_markup())
    await callback.answer()

@dp.callback_query(CheckoutStates.waiting_for_payment, F.data.startswith("pay_"))
async def checkout_payment(callback: CallbackQuery, state: FSMContext):
    payment = callback.data.split("_")[1]
    await state.update_data(payment_method=payment)
    await state.set_state(CheckoutStates.waiting_for_promo)

    builder = InlineKeyboardBuilder()
    builder.row(InlineKeyboardButton(text="➡️ O'tkazib yuborish", callback_data="promo_skip"))
    await callback.message.edit_text(
        "🎁 Promo-kodingiz bo'lsa kiriting (yoki o'tkazib yuboring):",
        reply_markup=builder.as_markup()
    )
    await callback.answer()

async def show_checkout_summary(user_id, state: FSMContext, message=None, callback=None):
    data = await state.get_data()
    items = get_cart(user_id)
    if not items:
        await state.clear()
        text = "❌ Savat bo'sh, buyurtma bekor qilindi."
        if callback:
            await callback.message.edit_text(text)
        elif message:
            await message.answer(text)
        return

    subtotal, discount, delivery_fee, amount = calculate_order_summary(items, data['courier'], data.get('promo_code', ''))
    await state.update_data(subtotal=subtotal, discount=discount, delivery_fee=delivery_fee, amount=amount)
    await state.set_state(CheckoutStates.waiting_for_confirm)

    items_txt = "".join(f"▪️ {name} × {qty} = {price*qty:,} UZS\n" for _, name, price, qty in items)
    courier_names = {"BTS": "BTS Kuryer", "UZPOST": "UzPost"}
    payment_names = {"click": "Click", "payme": "Payme", "humo": "Humo/Uzcard", "cash": "Naqd pul"}

    text = f"""
🧾 <b>Buyurtmangizni tasdiqlang:</b>

👤 Ism: <b>{data['full_name']}</b>
📞 Tel: <b>{data['phone']}</b>
📍 Manzil: <b>{data['address']}</b>
🚚 Yetkazuvchi: <b>{courier_names.get(data['courier'], data['courier'])}</b>
💳 To'lov: <b>{payment_names.get(data['payment_method'], data['payment_method'])}</b>

🛒 <b>Mahsulotlar:</b>
{items_txt}
💰 Mahsulotlar summasi: <b>{subtotal:,} UZS</b>
🎁 Chegirma: <b>-{discount:,} UZS</b>
🚚 Yetkazish narxi: <b>{delivery_fee:,} UZS</b>
💸 <b>Jami to'lov: {amount:,} UZS</b>
"""
    builder = InlineKeyboardBuilder()
    builder.row(InlineKeyboardButton(text="✅ Tasdiqlash", callback_data="checkout_confirm"))
    builder.row(InlineKeyboardButton(text="❌ Bekor qilish", callback_data="checkout_cancel"))

    if callback:
        await callback.message.edit_text(text, reply_markup=builder.as_markup())
    elif message:
        await message.answer(text, reply_markup=builder.as_markup())

@dp.callback_query(CheckoutStates.waiting_for_promo, F.data == "promo_skip")
async def checkout_promo_skip(callback: CallbackQuery, state: FSMContext):
    await state.update_data(promo_code="")
    await show_checkout_summary(callback.from_user.id, state, callback=callback)
    await callback.answer()

@dp.message(CheckoutStates.waiting_for_promo)
async def checkout_promo_text(message: Message, state: FSMContext):
    await state.update_data(promo_code=message.text.strip())
    await show_checkout_summary(message.from_user.id, state, message=message)

@dp.callback_query(CheckoutStates.waiting_for_confirm, F.data == "checkout_confirm")
async def checkout_confirm(callback: CallbackQuery, state: FSMContext):
    user_id = callback.from_user.id
    data = await state.get_data()
    items = get_cart(user_id)
    if not items:
        await state.clear()
        await callback.message.edit_text("❌ Savat bo'sh, buyurtma yaratilmadi.")
        await callback.answer()
        return

    order_items = [(pid, qty, price) for pid, name, price, qty in items]
    order_id = create_order(
        user_id=user_id,
        full_name=data['full_name'],
        phone=data['phone'],
        address=data['address'],
        courier=data['courier'],
        payment_method=data['payment_method'],
        promo_code=data.get('promo_code', ''),
        discount=data['discount'],
        delivery_fee=data['delivery_fee'],
        amount=data['amount'],
        items=order_items
    )
    clear_cart(user_id)
    await state.clear()

    builder = InlineKeyboardBuilder()
    builder.row(InlineKeyboardButton(text="🔍 Buyurtmalarim", callback_data="main_check_order"))
    builder.row(InlineKeyboardButton(text="⬅️ Bosh menuga", callback_data="back_to_main"))
    await callback.message.edit_text(
        f"✅ <b>Buyurtmangiz qabul qilindi!</b>\n\n🆔 Buyurtma raqami: <b>#{order_id}</b>\n💸 Summa: <b>{data['amount']:,} UZS</b>\n\nTez orada operatorlarimiz siz bilan bog'lanishadi.",
        reply_markup=builder.as_markup()
    )
    await callback.answer("Buyurtma qabul qilindi! ✅")

    notify_text = (
        f"🆕 <b>Yangi buyurtma tushdi!</b>\n\n🆔 #{order_id}\n👤 {data['full_name']}\n"
        f"📞 {data['phone']}\n💸 {data['amount']:,} UZS"
    )
    for admin_id in get_all_admin_ids():
        try:
            await bot.send_message(chat_id=admin_id, text=notify_text)
        except Exception:
            pass

@dp.callback_query(CheckoutStates.waiting_for_confirm, F.data == "checkout_cancel")
async def checkout_cancel(callback: CallbackQuery, state: FSMContext):
    await state.clear()
    await callback.message.edit_text("❌ Buyurtma bekor qilindi. Savatingiz saqlanib qoldi.")
    await callback.answer()

@dp.callback_query(F.data == "back_to_main")
async def back_to_main_handler(callback: CallbackQuery):
    first_name = callback.from_user.first_name
    user_id = callback.from_user.id
    is_admin = is_user_admin(user_id)
    try:
        await callback.message.edit_text(
            get_welcome_content(first_name),
            reply_markup=main_inline_keyboard(is_admin)
        )
    except Exception:
        await callback.message.delete()
        await callback.message.answer(
            get_welcome_content(first_name),
            reply_markup=main_inline_keyboard(is_admin)
        )
    await callback.answer()

@dp.callback_query(F.data == "main_profile")
async def main_profile_handler(callback: CallbackQuery):
    user_id = callback.from_user.id
    first_name = callback.from_user.first_name
    
    conn = get_db_connection()
    c = conn.cursor()
    c.execute("SELECT joined_at, username FROM users WHERE user_id = ?", (user_id,))
    res = c.fetchone()
    joined_at_str = "Noma'lum"
    username = ""
    if res:
        joined_at_str = res[0]
        username = res[1] or ""
        try:
            dt = datetime.fromisoformat(joined_at_str)
            joined_at_str = dt.strftime("%d.%m.%Y %H:%M")
        except Exception:
            pass
            
    c.execute("SELECT phone FROM orders WHERE user_id = ? ORDER BY id DESC LIMIT 1", (user_id,))
    phone_res = c.fetchone()
    phone = phone_res[0] if phone_res else "Kiritilmagan"
    
    c.execute("SELECT COUNT(*), SUM(CASE WHEN status != 'CANCELLED' THEN 1 ELSE 0 END) FROM orders WHERE user_id = ?", (user_id,))
    orders_res = c.fetchone()
    total_orders = orders_res[0] if orders_res else 0
    active_orders = orders_res[1] if orders_res else 0
    conn.close()
    
    profile_text = f"""
👤 <b>Mening Profilim:</b>

🆔 Telegram ID: <code>{user_id}</code>
👤 Ism: <b>{first_name}</b>
👤 Username: @{username if username else 'yo\'q'}
📞 Telefon: <b>{phone}</b>
📅 A'zo bo'lingan sana: <b>{joined_at_str}</b>

📊 <b>Buyurtmalar statistikasi:</b>
📦 Jami buyurtmalar: <b>{total_orders} ta</b>
⚡ Faol buyurtmalar: <b>{active_orders} ta</b>
"""
    builder = InlineKeyboardBuilder()
    builder.row(InlineKeyboardButton(text="⬅️ Bosh menuga qaytish", callback_data="back_to_main"))
    await callback.message.edit_text(profile_text, reply_markup=builder.as_markup())
    await callback.answer()

@dp.callback_query(F.data == "main_check_order")
async def main_check_order_handler(callback: CallbackQuery):
    user_id = callback.from_user.id
    orders = get_user_orders(user_id)
    
    text = "🔍 <b>Buyurtmalarni tekshirish:</b>\n\n"
    builder = InlineKeyboardBuilder()
    
    status_map = {
        'PENDING_PAYMENT': "⏳ To'lov kutilmoqda",
        'PAID': "✅ To'langan",
        'SHIPPED': "🚚 Yo'lda",
        'DELIVERED': "📬 Yetkazilgan",
        'CANCELLED': "❌ Bekor qilingan"
    }
    
    if orders:
        text += "Oxirgi buyurtmalaringiz ro'yxati. Tafsilotlarni ko'rish uchun tanlang:\n\n"
        for oid, amount, status, created_at in orders[:5]:
            dt = datetime.fromisoformat(created_at).strftime("%d.%m.%Y %H:%M")
            status_txt = status_map.get(status, status)
            text += f"📦 <b>Buyurtma #{oid}</b> ({dt})\n   Summa: <b>{amount:,} UZS</b> | {status_txt}\n\n"
            builder.row(InlineKeyboardButton(text=f"Boshqarish #{oid}", callback_data=f"check_detail_{oid}"))
    else:
        text += "Sizda hali hech qanday buyurtma mavjud emas. 📦"
        
    builder.row(InlineKeyboardButton(text="🔍 ID bo'yicha qidirish", callback_data="check_by_id"))
    builder.row(InlineKeyboardButton(text="⬅️ Bosh menuga qaytish", callback_data="back_to_main"))
    
    await callback.message.edit_text(text, reply_markup=builder.as_markup())
    await callback.answer()

@dp.callback_query(F.data == "check_by_id")
async def check_by_id_handler(callback: CallbackQuery, state: FSMContext):
    await state.set_state(OrderLookupStates.waiting_for_order_id)
    await callback.message.edit_text("🔍 Iltimos, buyurtmangizning ID raqamini kiriting (masalan: 1 yoki 12):\n\n<i>Yoki bekor qilish uchun /cancel deb yozing.</i>")
    await callback.answer()

@dp.message(OrderLookupStates.waiting_for_order_id)
async def process_order_lookup_id(message: Message, state: FSMContext):
    order_id_str = message.text.strip()
    if not order_id_str.isdigit():
        await message.answer("❌ Noto'g'ri ID format! Qayta kiriting:")
        return
        
    order_id = int(order_id_str)
    order, items = get_order_details(order_id)
    
    if not order:
        await message.answer("❌ Bunday ID raqamli buyurtma topilmadi! Qayta kiriting yoki bekor qilish uchun /cancel yozing:")
        return
        
    user_id = message.from_user.id
    if order[1] != user_id and not is_user_admin(user_id):
        await message.answer("🔒 Bu buyurtma tafsilotlarini ko'rishga ruxsatingiz yo'q! Boshqa ID kiriting:")
        return
        
    await state.clear()
    
    status_map = {
        'PENDING_PAYMENT': "⏳ To'lov kutilmoqda",
        'PAID': "✅ To'langan",
        'SHIPPED': "🚚 Yo'lda",
        'DELIVERED': "📬 Yetkazilgan",
        'CANCELLED': "❌ Bekor qilingan"
    }
    
    dt = datetime.fromisoformat(order[12]).strftime("%d.%m.%Y %H:%M")
    items_txt = ""
    for _, name, qty, price in items:
        items_txt += f"▪️ {name} ({qty} dona) × {price:,} UZS = {price*qty:,} UZS\n"
        
    text = f"""
🧾 <b>Buyurtma #{order[0]} tafsilotlari:</b>

📅 Vaqt: <b>{dt}</b>
👤 Mijoz: <b>{order[2]}</b>
📞 Telefon: <b>{order[3]}</b>
📍 Manzil: <b>{order[4] or "Kiritilmagan"}</b>
🚚 Yetkazuvchi: <b>{order[5]}</b>
💳 To'lov turi: <b>{order[6].upper()}</b>
⚙️ Status: <b>{status_map.get(order[11], order[11])}</b>

🛒 <b>Mahsulotlar:</b>
{items_txt}
🎁 Chegirma: <b>-{order[8]:,} UZS</b>
🚚 Yetkazish: <b>{order[9]:,} UZS</b>
💸 <b>Jami:</b> <b>{order[10]:,} UZS</b>
"""
    builder = InlineKeyboardBuilder()
    builder.row(InlineKeyboardButton(text="⬅️ Buyurtmalarga qaytish", callback_data="main_check_order"))
    await message.answer(text, reply_markup=builder.as_markup())

@dp.callback_query(F.data.startswith("check_detail_"))
async def check_detail_callback(callback: CallbackQuery):
    order_id = int(callback.data.split("_")[2])
    order, items = get_order_details(order_id)

    if not order:
        await callback.answer("Buyurtma topilmadi", show_alert=True)
        return

    user_id = callback.from_user.id
    if order[1] != user_id and not is_user_admin(user_id):
        await callback.answer("🔒 Bu buyurtmani ko'rishga ruxsatingiz yo'q!", show_alert=True)
        return

    status_map = {
        'PENDING_PAYMENT': "⏳ To'lov kutilmoqda",
        'PAID': "✅ To'langan",
        'SHIPPED': "🚚 Yo'lda",
        'DELIVERED': "📬 Yetkazilgan",
        'CANCELLED': "❌ Bekor qilingan"
    }

    dt = datetime.fromisoformat(order[12]).strftime("%d.%m.%Y %H:%M")
    items_txt = ""
    for _, name, qty, price in items:
        items_txt += f"▪️ {name} ({qty} dona) × {price:,} UZS = {price*qty:,} UZS\n"

    text = f"""
🧾 <b>Buyurtma #{order[0]} tafsilotlari:</b>

📅 Vaqt: <b>{dt}</b>
👤 Mijoz: <b>{order[2]}</b>
📞 Telefon: <b>{order[3]}</b>
📍 Manzil: <b>{order[4] or "Kiritilmagan"}</b>
🚚 Yetkazuvchi: <b>{order[5]}</b>
💳 To'lov turi: <b>{order[6].upper()}</b>
⚙️ Status: <b>{status_map.get(order[11], order[11])}</b>

🛒 <b>Mahsulotlar:</b>
{items_txt}
🎁 Chegirma: <b>-{order[8]:,} UZS</b>
🚚 Yetkazish: <b>{order[9]:,} UZS</b>
💸 <b>Jami:</b> <b>{order[10]:,} UZS</b>
"""
    builder = InlineKeyboardBuilder()
    builder.row(InlineKeyboardButton(text="⬅️ Buyurtmalarga qaytish", callback_data="main_check_order"))
    await callback.message.edit_text(text, reply_markup=builder.as_markup())
    await callback.answer()

@dp.message(Command("cancel"))
@dp.message(F.text.lower() == "cancel")
async def cancel_handler(message: Message, state: FSMContext):
    current_state = await state.get_state()
    if current_state is None:
        return
    await state.clear()
    is_admin = is_user_admin(message.from_user.id)
    await message.answer("❌ Amal bekor qilindi.", reply_markup=main_inline_keyboard(is_admin))

@dp.message(Command("admin_login"))
async def admin_login(message: Message):
    args = message.text.split()
    if len(args) < 2:
        await message.answer("Iltimos, parolni kiriting. Masalan: <code>/admin_login parol</code>")
        return
        
    passcode = args[1]
    if passcode == ADMIN_PASSCODE:
        user_id = message.from_user.id
        make_user_admin(user_id)
        await message.answer("✅ Siz muvaffaqiyatli admin bo'ldingiz! Bosh menyuda admin panel tugmasi paydo bo'ldi.", reply_markup=main_inline_keyboard(True))
    else:
        await message.answer("❌ Noto'g'ri parol!")

@dp.message(Command("admin"))
async def admin_panel_text_command(message: Message):
    user_id = message.from_user.id
    if not is_user_admin(user_id):
        await message.answer("Kechirasiz, siz admin emassiz 🔒")
        return
    await message.answer("👨‍💻 Admin Panelga xush kelibsiz. Bo'limlardan birini tanlang:", reply_markup=admin_inline_keyboard())

@dp.callback_query(F.data == "admin_home")
async def admin_home_handler(callback: CallbackQuery):
    user_id = callback.from_user.id
    if not is_user_admin(user_id):
        await callback.answer("Kechirasiz, siz admin emassiz 🔒", show_alert=True)
        return
    await callback.message.edit_text("👨‍💻 Admin Panelga xush kelibsiz. Bo'limlardan birini tanlang:", reply_markup=admin_inline_keyboard())
    await callback.answer()

@dp.callback_query(F.data == "admin_stats")
async def admin_stats_callback(callback: CallbackQuery):
    user_id = callback.from_user.id
    if not is_user_admin(user_id): return
    
    total_users, total_orders, total_rev, pending_orders = get_stats()
    
    stats_text = f"""
📊 <b>ZOODI Tizim Statistikasi:</b>

👤 Jami a'zolar: <b>{total_users} ta</b>
📦 Jami buyurtmalar: <b>{total_orders} ta</b>
⏳ To'lov kutilayotgan buyurtmalar: <b>{pending_orders} ta</b>
💰 Jami daromad (faol buyurtmalardan): <b>{total_rev:,} UZS</b>
"""
    builder = InlineKeyboardBuilder()
    builder.row(InlineKeyboardButton(text="⬅️ Admin panelga", callback_data="admin_home"))
    await callback.message.edit_text(stats_text, reply_markup=builder.as_markup())
    await callback.answer()

@dp.callback_query(F.data == "admin_orders")
async def admin_orders_callback(callback: CallbackQuery):
    user_id = callback.from_user.id
    if not is_user_admin(user_id): return
    
    orders = get_all_orders(15)
    if not orders:
        builder = InlineKeyboardBuilder()
        builder.row(InlineKeyboardButton(text="⬅️ Admin panelga", callback_data="admin_home"))
        await callback.message.edit_text("Hozircha buyurtmalar yo'q.", reply_markup=builder.as_markup())
        await callback.answer()
        return
        
    text = "📦 <b>So'nggi buyurtmalar:</b>\n\n"
    builder = InlineKeyboardBuilder()
    
    status_map = {
        'PENDING_PAYMENT': "⏳ To'lov kutilmoqda",
        'PAID': "✅ To'langan",
        'SHIPPED': "🚚 Yo'lda",
        'DELIVERED': "📬 Yetkazilgan",
        'CANCELLED': "❌ Bekor qilingan"
    }
    
    for oid, name, amount, status, created_at in orders:
        status_txt = status_map.get(status, status)
        text += f"▪  <b>#{oid}</b> | Mijoz: {name} | Summa: <b>{amount:,} UZS</b>\n   Status: {status_txt}\n\n"
        builder.row(InlineKeyboardButton(text=f"Boshqarish #{oid}", callback_data=f"adm_order_{oid}"))
        
    builder.row(InlineKeyboardButton(text="⬅️ Admin panelga", callback_data="admin_home"))
    await callback.message.edit_text(text, reply_markup=builder.as_markup())
    await callback.answer()

@dp.callback_query(F.data.startswith("adm_order_"))
async def admin_order_details(callback: CallbackQuery):
    user_id = callback.from_user.id
    if not is_user_admin(user_id): return
    
    order_id = int(callback.data.split("_")[2])
    order, items = get_order_details(order_id)
    
    if not order:
        await callback.answer("Buyurtma topilmadi", show_alert=True)
        return
        
    status_map = {
        'PENDING_PAYMENT': "⏳ To'lov kutilmoqda",
        'PAID': "✅ To'langan",
        'SHIPPED': "🚚 Yo'lda",
        'DELIVERED': "📬 Yetkazilgan",
        'CANCELLED': "❌ Bekor qilingan"
    }
    
    items_txt = ""
    for _, name, qty, price in items:
        items_txt += f"▪️ {name} ({qty} dona) × {price:,} UZS = {price*qty:,} UZS\n"
        
    text = f"""
🧾 <b>Buyurtma #{order[0]} tafsilotlari (Admin):</b>

👤 Mijoz: <b>{order[2]}</b>
📞 Telefon: <b>{order[3]}</b>
📍 Manzil: <b>{order[4] or "Kiritilmagan"}</b>
🚚 Yetkazuvchi: <b>{order[5]}</b>
💳 To'lov turi: <b>{order[6].upper()}</b>
⚙️ Status: <b>{status_map.get(order[11], order[11])}</b>

🛒 <b>Mahsulotlar:</b>
{items_txt}
💸 Jami summa: <b>{order[10]:,} UZS</b>
"""
    builder = InlineKeyboardBuilder()
    builder.row(
        InlineKeyboardButton(text="To'landi ✅", callback_data=f"adm_status_{order_id}_PAID"),
        InlineKeyboardButton(text="Yo'lda 🚚", callback_data=f"adm_status_{order_id}_SHIPPED")
    )
    builder.row(
        InlineKeyboardButton(text="Yetkazildi 📬", callback_data=f"adm_status_{order_id}_DELIVERED"),
        InlineKeyboardButton(text="Bekor qilish ❌", callback_data=f"adm_status_{order_id}_CANCELLED")
    )
    builder.row(InlineKeyboardButton(text="⬅️ Orqaga", callback_data="adm_back_orders"))
    
    await callback.message.edit_text(text, reply_markup=builder.as_markup())
    await callback.answer()

@dp.callback_query(F.data.startswith("adm_status_"))
async def admin_change_status(callback: CallbackQuery):
    user_id = callback.from_user.id
    if not is_user_admin(user_id): return
    
    parts = callback.data.split("_")
    order_id = int(parts[2])
    new_status = parts[3]
    
    update_order_status(order_id, new_status)
    
    status_map = {
        'PENDING_PAYMENT': "⏳ To'lov kutilmoqda",
        'PAID': "✅ To'langan",
        'SHIPPED': "🚚 Yo'lda",
        'DELIVERED': "📬 Yetkazilgan",
        'CANCELLED': "❌ Bekor qilingan"
    }
    
    order, items = get_order_details(order_id)
    
    try:
        cust_id = order[1]
        cust_msg = f"🔄 <b>Buyurtmangiz statusi yangilandi!</b>\n\n🆔 Buyurtma: <b>#{order_id}</b>\n⚙️ Yangi status: <b>{status_map[new_status]}</b>"
        await bot.send_message(chat_id=cust_id, text=cust_msg)
    except Exception:
        pass
        
    await callback.answer(f"Status '{new_status}' ga o'zgartirildi!")
    
    items_txt = ""
    for _, name, qty, price in items:
        items_txt += f"▪  {name} ({qty} dona) × {price:,} UZS = {price*qty:,} UZS\n"
        
    text = f"""
🧾 <b>Buyurtma #{order[0]} tafsilotlari (Admin):</b>

👤 Mijoz: <b>{order[2]}</b>
📞 Telefon: <b>{order[3]}</b>
📍 Manzil: <b>{order[4] or "Kiritilmagan"}</b>
🚚 Yetkazuvchi: <b>{order[5]}</b>
💳 To'lov turi: <b>{order[6].upper()}</b>
⚙️ Status: <b>{status_map.get(order[11], order[11])}</b>

🛒 <b>Mahsulotlar:</b>
{items_txt}
💸 Jami summa: <b>{order[10]:,} UZS</b>
"""
    builder = InlineKeyboardBuilder()
    builder.row(
        InlineKeyboardButton(text="To'landi ✅", callback_data=f"adm_status_{order_id}_PAID"),
        InlineKeyboardButton(text="Yo'lda 🚚", callback_data=f"adm_status_{order_id}_SHIPPED")
    )
    builder.row(
        InlineKeyboardButton(text="Yetkazildi 📬", callback_data=f"adm_status_{order_id}_DELIVERED"),
        InlineKeyboardButton(text="Bekor qilish ❌", callback_data=f"adm_status_{order_id}_CANCELLED")
    )
    builder.row(InlineKeyboardButton(text="⬅️ Orqaga", callback_data="adm_back_orders"))
    
    await callback.message.edit_text(text, reply_markup=builder.as_markup())

@dp.callback_query(F.data == "adm_back_orders")
async def admin_back_orders_cb(callback: CallbackQuery):
    user_id = callback.from_user.id
    if not is_user_admin(user_id): return
    
    orders = get_all_orders(15)
    if not orders:
        builder = InlineKeyboardBuilder()
        builder.row(InlineKeyboardButton(text="⬅️ Admin panelga", callback_data="admin_home"))
        await callback.message.edit_text("Hozircha buyurtmalar yo'q.", reply_markup=builder.as_markup())
        await callback.answer()
        return
        
    text = "📦 <b>So'nggi buyurtmalar:</b>\n\n"
    builder = InlineKeyboardBuilder()
    
    status_map = {
        'PENDING_PAYMENT': "⏳ To'lov kutilmoqda",
        'PAID': "✅ To'langan",
        'SHIPPED': "🚚 Yo'lda",
        'DELIVERED': "📬 Yetkazilgan",
        'CANCELLED': "❌ Bekor qilingan"
    }
    
    for oid, name, amount, status, created_at in orders:
        status_txt = status_map.get(status, status)
        text += f"▪  <b>#{oid}</b> | Mijoz: {name} | Summa: <b>{amount:,} UZS</b>\n   Status: {status_txt}\n\n"
        builder.row(InlineKeyboardButton(text=f"Boshqarish #{oid}", callback_data=f"adm_order_{oid}"))
        
    builder.row(InlineKeyboardButton(text="⬅️ Admin panelga", callback_data="admin_home"))
    await callback.message.edit_text(text, reply_markup=builder.as_markup())
    await callback.answer()

@dp.callback_query(F.data == "admin_products")
async def admin_manage_products(callback: CallbackQuery):
    user_id = callback.from_user.id
    if not is_user_admin(user_id): return
    
    conn = get_db_connection()
    c = conn.cursor()
    c.execute("SELECT id, name, price, category FROM products WHERE is_active = 1")
    products = c.fetchall()
    conn.close()
    
    text = "🛍️ <b>Tizimdagi faol mahsulotlar:</b>\n\n"
    builder = InlineKeyboardBuilder()
    
    for pid, name, price, cat in products:
        text += f"▪️ {name} ({cat}) - <b>{price:,} UZS</b>\n"
        builder.row(InlineKeyboardButton(text=f"❌ O'chirish: {name[:16]}", callback_data=f"adm_delprod_{pid}"))
        
    builder.row(InlineKeyboardButton(text="➕ Yangi mahsulot qo'shish", callback_data="adm_addprod_start"))
    builder.row(InlineKeyboardButton(text="⬅️ Admin panelga", callback_data="admin_home"))
    await callback.message.edit_text(text, reply_markup=builder.as_markup())
    await callback.answer()

@dp.callback_query(F.data.startswith("adm_delprod_"))
async def admin_delete_product_cb(callback: CallbackQuery):
    user_id = callback.from_user.id
    if not is_user_admin(user_id): return
    
    product_id = int(callback.data.split("_")[2])
    prod = get_product_by_id(product_id)
    if not prod:
        await callback.answer("Mahsulot topilmadi", show_alert=True)
        return
        
    delete_product(product_id)
    await callback.answer(f"✅ {prod[1]} o'chirildi (arxivlandi)!")
    
    conn = get_db_connection()
    c = conn.cursor()
    c.execute("SELECT id, name, price, category FROM products WHERE is_active = 1")
    products = c.fetchall()
    conn.close()
    
    text = "🛍️ <b>Tizimdagi faol mahsulotlar:</b>\n\n"
    builder = InlineKeyboardBuilder()
    
    for pid, name, price, cat in products:
        text += f"▪️ {name} ({cat}) - <b>{price:,} UZS</b>\n"
        builder.row(InlineKeyboardButton(text=f"❌ O'chirish: {name[:16]}", callback_data=f"adm_delprod_{pid}"))
        
    builder.row(InlineKeyboardButton(text="➕ Yangi mahsulot qo'shish", callback_data="adm_addprod_start"))
    builder.row(InlineKeyboardButton(text="⬅️ Admin panelga", callback_data="admin_home"))
    await callback.message.edit_text(text, reply_markup=builder.as_markup())

@dp.callback_query(F.data == "adm_addprod_start")
async def admin_add_product_start(callback: CallbackQuery, state: FSMContext):
    user_id = callback.from_user.id
    if not is_user_admin(user_id): return
    
    await state.set_state(AddProductStates.waiting_for_category)
    await callback.message.delete()
    await callback.message.answer("📝 Yangi mahsulot turkumini (Category) yozing (Masalan: 📱 Telefonlar yoki 🎧 Aksessuarlar):\n\n<i>Bekor qilish uchun /cancel deb yozing.</i>")
    await callback.answer()

@dp.message(AddProductStates.waiting_for_category)
async def add_product_category(message: Message, state: FSMContext):
    await state.update_data(category=message.text.strip())
    await state.set_state(AddProductStates.waiting_for_name)
    await message.answer("📝 Mahsulot nomini kiriting:")

@dp.message(AddProductStates.waiting_for_name)
async def add_product_name(message: Message, state: FSMContext):
    await state.update_data(name=message.text.strip())
    await state.set_state(AddProductStates.waiting_for_price)
    await message.answer("💰 Mahsulot narxini faqat raqamlarda kiriting (so'mda, masalan: 1200000):")

@dp.message(AddProductStates.waiting_for_price)
async def add_product_price(message: Message, state: FSMContext):
    price_str = message.text.strip()
    if not price_str.isdigit():
        await message.answer("❌ Narx faqat raqamlardan iborat bo'lishi kerak! Qayta kiriting:")
        return
        
    await state.update_data(price=int(price_str))
    await state.set_state(AddProductStates.waiting_for_image)
    
    builder = InlineKeyboardBuilder()
    builder.row(InlineKeyboardButton(text="Rasm yo'q ➡️", callback_data="addprod_noimage"))
    await message.answer("Havola (Image URL) kiriting yoki quyidagi tugmani bosing:", reply_markup=builder.as_markup())

async def process_product_image(image_url, state: FSMContext, message_or_callback):
    img = None if image_url == "noimage" else image_url
    await state.update_data(image=img)
    await state.set_state(AddProductStates.waiting_for_desc)
    
    text = "📝 Mahsulot haqida qisqacha tavsif (Description) kiriting:"
    if isinstance(message_or_callback, CallbackQuery):
        await message_or_callback.message.answer(text)
    else:
        await message_or_callback.answer(text)

@dp.callback_query(AddProductStates.waiting_for_image, F.data == "addprod_noimage")
async def add_product_image_skip(callback: CallbackQuery, state: FSMContext):
    await process_product_image("noimage", state, callback)
    await callback.answer()

@dp.message(AddProductStates.waiting_for_image)
async def add_product_image_text(message: Message, state: FSMContext):
    await process_product_image(message.text.strip(), state, message)

@dp.message(AddProductStates.waiting_for_desc)
async def add_product_desc(message: Message, state: FSMContext):
    desc = message.text.strip()
    data = await state.get_data()
    
    add_product(
        name=data['name'],
        price=data['price'],
        category=data['category'],
        image=data['image'],
        description=desc
    )
    await state.clear()
    
    builder = InlineKeyboardBuilder()
    builder.row(InlineKeyboardButton(text="⚙️ Admin panelga", callback_data="admin_home"))
    await message.answer(f"✅ Yangi mahsulot muvaffaqiyatli qo'shildi:\n\n<b>{data['name']}</b> ({data['category']}) - <b>{data['price']:,} UZS</b>", reply_markup=builder.as_markup())

@dp.callback_query(F.data == "admin_broadcast")
async def admin_broadcast_start(callback: CallbackQuery, state: FSMContext):
    user_id = callback.from_user.id
    if not is_user_admin(user_id): return
    
    await state.set_state(BroadcastStates.waiting_for_message)
    await callback.message.edit_text("📢 Barcha foydalanuvchilarga yuboriladigan xabarni yozing (matn, rasm yoki video bo'lishi mumkin):\n\n<i>Bekor qilish uchun /cancel deb yozing.</i>")
    await callback.answer()

@dp.message(BroadcastStates.waiting_for_message)
async def admin_broadcast_send(message: Message, state: FSMContext):
    user_id = message.from_user.id
    if not is_user_admin(user_id): return
    
    users = get_all_users()
    if not users:
        await message.answer("Tizimda foydalanuvchilar yo'q!")
        await state.clear()
        return
        
    await message.answer(f"📢 Reklama {len(users)} ta foydalanuvchiga yuborilmoqda. Iltimos kuting...")
    
    success = 0
    failed = 0
    for uid in users:
        try:
            await bot.copy_message(chat_id=uid, from_chat_id=message.chat.id, message_id=message.message_id)
            success += 1
        except Exception:
            failed += 1
            
    await state.clear()
    
    builder = InlineKeyboardBuilder()
    builder.row(InlineKeyboardButton(text="⚙️ Admin panelga", callback_data="admin_home"))
    await message.answer(f"📢 Reklama tarqatish yakunlandi:\n\n✅ Muvaffaqiyatli: <b>{success} ta</b>\n❌ Yuborilmadi: <b>{failed} ta</b>", reply_markup=builder.as_markup())

@dp.message()
async def echo_message(message: Message):
    user_id = message.from_user.id
    is_admin = is_user_admin(user_id)
    await message.answer("Kechirasiz, bu buyruqni tushunmadim 😕\nBotdan foydalanish uchun bosh menyudagi inline tugmalardan foydalaning.", reply_markup=main_inline_keyboard(is_admin))

async def main():
    logger.info("Initializing database...")
    init_db()
    
    logger.info("Starting Telegram Bot polling...")
    await bot.delete_webhook(drop_pending_updates=True)
    await dp.start_polling(bot)

if __name__ == "__main__":
    asyncio.run(main())