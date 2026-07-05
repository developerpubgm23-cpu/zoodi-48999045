import { createServerFn } from "@tanstack/react-start";
import type { Json, TablesUpdate } from "@/integrations/supabase/types";
import { ADMIN_TELEGRAM_ID } from "./app-config";

export type OrderStatus = "pending" | "paid" | "processing" | "shipped" | "delivered" | "cancelled";
export type PaymentMethod = "cash" | "click" | "payme";
export type DeliveryMethod = "courier" | "self_pickup" | "bts" | "uzpost";
export type OrderPriority = "normal" | "urgent";

export interface OrderItem {
  productId: string;
  title: string;
  image: string;
  price: number;
  quantity: number;
}

export interface OrderStatusEvent {
  id: string;
  order_id: string;
  previous_status: OrderStatus | null;
  new_status: OrderStatus;
  note: string;
  actor_telegram_id: number | null;
  created_at: string;
}

export interface OrderRecord {
  id: string;
  telegram_id: number | null;
  telegram_username: string | null;
  telegram_first_name: string | null;
  telegram_last_name: string | null;
  customer_name: string;
  phone: string;
  address: string;
  comment: string;
  delivery_method: DeliveryMethod;
  delivery_time: string;
  payment_method: PaymentMethod;
  items: OrderItem[];
  subtotal: number;
  discount: number;
  total: number;
  status: OrderStatus;
  payment_url: string | null;
  inpay_order_id: string | null;
  admin_note: string;
  priority: OrderPriority;
  source: string;
  created_at: string;
  updated_at: string;
  status_events?: OrderStatusEvent[];
}

export type CreateOrderInput = Omit<
  OrderRecord,
  "id" | "created_at" | "updated_at" | "admin_note" | "priority" | "source" | "status_events"
> & {
  telegram_init_data?: string;
};

const STATUSES: OrderStatus[] = ["pending", "paid", "processing", "shipped", "delivered", "cancelled"];
const PAYMENT_METHODS: PaymentMethod[] = ["cash", "click", "payme"];
const DELIVERY_METHODS: DeliveryMethod[] = ["courier", "self_pickup", "bts", "uzpost"];
const PRIORITIES: OrderPriority[] = ["normal", "urgent"];

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function isOrderItem(value: unknown): value is OrderItem {
  return (
    isRecord(value) &&
    typeof value.productId === "string" &&
    typeof value.title === "string" &&
    typeof value.image === "string" &&
    typeof value.price === "number" &&
    value.price >= 0 &&
    typeof value.quantity === "number" &&
    value.quantity > 0
  );
}

function normalizeOrder(row: Record<string, unknown>): OrderRecord {
  return {
    id: String(row.id),
    telegram_id: row.telegram_id == null ? null : Number(row.telegram_id),
    telegram_username: row.telegram_username == null ? null : String(row.telegram_username),
    telegram_first_name: row.telegram_first_name == null ? null : String(row.telegram_first_name),
    telegram_last_name: row.telegram_last_name == null ? null : String(row.telegram_last_name),
    customer_name: String(row.customer_name ?? ""),
    phone: String(row.phone ?? ""),
    address: String(row.address ?? ""),
    comment: String(row.comment ?? ""),
    delivery_method: DELIVERY_METHODS.includes(row.delivery_method as DeliveryMethod)
      ? (row.delivery_method as DeliveryMethod)
      : "courier",
    delivery_time: String(row.delivery_time ?? ""),
    payment_method: PAYMENT_METHODS.includes(row.payment_method as PaymentMethod)
      ? (row.payment_method as PaymentMethod)
      : "cash",
    items: Array.isArray(row.items) ? row.items.filter(isOrderItem) : [],
    subtotal: Number(row.subtotal ?? 0),
    discount: Number(row.discount ?? 0),
    total: Number(row.total ?? 0),
    status: STATUSES.includes(row.status as OrderStatus) ? (row.status as OrderStatus) : "pending",
    payment_url: row.payment_url == null ? null : String(row.payment_url),
    inpay_order_id: row.inpay_order_id == null ? null : String(row.inpay_order_id),
    admin_note: String(row.admin_note ?? ""),
    priority: PRIORITIES.includes(row.priority as OrderPriority) ? (row.priority as OrderPriority) : "normal",
    source: String(row.source ?? "telegram-mini-app"),
    created_at: String(row.created_at ?? ""),
    updated_at: String(row.updated_at ?? ""),
  };
}

async function verifyUser(initData: string, expectedTelegramId?: number) {
  const botToken = process.env.TELEGRAM_BOT_TOKEN;
  if (!botToken) throw new Error("Telegram bot token sozlanmagan");
  const { verifyTelegramInitDataValue } = await import("./telegram-auth.server");
  const result = verifyTelegramInitDataValue(initData, botToken);
  if (!result.ok || !result.user) throw new Error("Telegram tekshiruvi muvaffaqiyatsiz");
  if (expectedTelegramId && result.user.id !== expectedTelegramId) throw new Error("Telegram ID mos kelmadi");
  return result.user;
}

async function verifyAdmin(initData: string) {
  const user = await verifyUser(initData);
  const adminId = Number(process.env.ADMIN_TELEGRAM_ID || ADMIN_TELEGRAM_ID);
  if (user.id !== adminId) throw new Error("Admin ruxsati yo'q");
  return user.id;
}

interface PromoRule {
  rate: number;
  minSubtotal?: number;
}
const PROMO_CODES: Record<string, PromoRule> = {
  ZOODI5: { rate: 0.05 },
  ZOODI3: { rate: 0.03, minSubtotal: 100_000 },
};

export const createOrder = createServerFn({ method: "POST" })
  .inputValidator((input: CreateOrderInput & { promo_code?: string }) => {
    if (!input || typeof input !== "object") throw new Error("Buyurtma ma'lumotlari kerak");
    if (!input.telegram_init_data) throw new Error("Telegram autentifikatsiyasi kerak");
    if (!input.customer_name?.trim()) throw new Error("Mijoz ismi kerak");
    if (!input.phone?.trim()) throw new Error("Telefon raqami kerak");
    if (!DELIVERY_METHODS.includes(input.delivery_method)) throw new Error("Yetkazish usuli noto'g'ri");
    if (!PAYMENT_METHODS.includes(input.payment_method)) throw new Error("To'lov usuli noto'g'ri");
    if (!Array.isArray(input.items) || input.items.length === 0 || !input.items.every(isOrderItem)) {
      throw new Error("Mahsulotlar ro'yxati noto'g'ri");
    }
    return input;
  })
  .handler(async ({ data }) => {
    // Verify Telegram identity — no fallback to client-supplied fields.
    const verifiedUser = await verifyUser(data.telegram_init_data!, data.telegram_id ?? undefined);

    // Recompute pricing server-side from the canonical catalog.
    const { PRODUCTS } = await import("./products");
    const rebuiltItems: OrderItem[] = [];
    let subtotal = 0;
    for (const item of data.items) {
      const product = PRODUCTS.find((p) => p.id === item.productId);
      if (!product) throw new Error(`Mahsulot topilmadi: ${item.productId}`);
      const quantity = Math.max(1, Math.floor(item.quantity));
      const price = product.price;
      subtotal += price * quantity;
      rebuiltItems.push({
        productId: product.id,
        title: item.title || product.title,
        image: item.image || product.images[0],
        price,
        quantity,
      });
    }

    // Server-side promo validation.
    const promoCode = (data as { promo_code?: string }).promo_code?.trim().toUpperCase();
    const rule = promoCode ? PROMO_CODES[promoCode] : undefined;
    const eligible = rule && (!rule.minSubtotal || subtotal >= rule.minSubtotal);
    const discountRate = eligible && rule ? rule.rate : 0;
    const discount = Math.round(subtotal * discountRate);
    const total = subtotal - discount;

    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: inserted, error } = await supabaseAdmin
      .from("orders")
      .insert({
        telegram_id: verifiedUser.id,
        telegram_username: verifiedUser.username ?? null,
        telegram_first_name: verifiedUser.first_name ?? null,
        telegram_last_name: verifiedUser.last_name ?? null,
        customer_name: data.customer_name.trim(),
        phone: data.phone.trim(),
        address: data.address?.trim() ?? "",
        comment: data.comment?.trim() ?? "",
        delivery_method: data.delivery_method,
        delivery_time: data.delivery_time ?? "",
        payment_method: data.payment_method,
        items: rebuiltItems as unknown as Json,
        subtotal,
        discount,
        total,
        status: "pending",
        payment_url: null,
        inpay_order_id: null,
      })
      .select("*")
      .single();

    if (error || !inserted) throw new Error(error?.message ?? "Buyurtma saqlanmadi");

    // Fire-and-forget Telegram notification to admin + customer.
    try {
      const { notifyAdminNewOrder } = await import("./telegram-notify.server");
      const record = normalizeOrder(inserted as Record<string, unknown>);
      await notifyAdminNewOrder(record);
    } catch (err) {
      console.error("notifyAdminNewOrder failed", err);
    }

    return {
      id: inserted.id as string,
      total,
      discount,
      subtotal,
    };
  });

export const setOrderPayment = createServerFn({ method: "POST" })
  .inputValidator((input: { id: string; payment_url: string; inpay_order_id: string | null; initData: string }) => {
    if (!input?.id) throw new Error("order id required");
    if (!input.payment_url?.startsWith("http")) throw new Error("payment url required");
    if (!input.initData) throw new Error("initData required");
    return input;
  })
  .handler(async ({ data }) => {
    const user = await verifyUser(data.initData);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    // Ensure the caller owns this order (or is admin).
    const { data: existing } = await supabaseAdmin
      .from("orders")
      .select("telegram_id")
      .eq("id", data.id)
      .single();
    const adminId = Number(process.env.ADMIN_TELEGRAM_ID || ADMIN_TELEGRAM_ID);
    if (!existing || (existing.telegram_id !== user.id && user.id !== adminId)) {
      throw new Error("Ruxsat yo'q");
    }

    const { error } = await supabaseAdmin
      .from("orders")
      .update({ payment_url: data.payment_url, inpay_order_id: data.inpay_order_id })
      .eq("id", data.id);
    if (error) throw new Error(error.message);
    return { ok: true } as const;
  });

export const listOrdersByTelegramId = createServerFn({ method: "POST" })
  .inputValidator((input: { telegramId: number; initData: string }) => {
    if (!input || typeof input.telegramId !== "number") throw new Error("telegramId required");
    if (!input.initData) throw new Error("initData required");
    return input;
  })
  .handler(async ({ data }) => {
    await verifyUser(data.initData, data.telegramId);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: rows, error } = await supabaseAdmin
      .from("orders")
      .select("*")
      .eq("telegram_id", data.telegramId)
      .order("created_at", { ascending: false })
      .limit(100);
    if (error) throw new Error(error.message);
    return (rows ?? []).map((row) => normalizeOrder(row as Record<string, unknown>));
  });

export const listAllOrders = createServerFn({ method: "POST" })
  .inputValidator((input: { initData: string }) => {
    if (!input?.initData) throw new Error("initData required");
    return input;
  })
  .handler(async ({ data }) => {
    await verifyAdmin(data.initData);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: rows, error } = await supabaseAdmin
      .from("orders")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(500);
    if (error) throw new Error(error.message);
    return (rows ?? []).map((row) => normalizeOrder(row as Record<string, unknown>));
  });

export const updateOrderAdmin = createServerFn({ method: "POST" })
  .inputValidator(
    (input: {
      initData: string;
      id: string;
      status?: OrderStatus;
      admin_note?: string;
      priority?: OrderPriority;
    }) => {
      if (!input?.initData) throw new Error("initData required");
      if (!input.id) throw new Error("order id required");
      if (input.status && !STATUSES.includes(input.status)) throw new Error("invalid status");
      if (input.priority && !PRIORITIES.includes(input.priority)) throw new Error("invalid priority");
      return input;
    },
  )
  .handler(async ({ data }) => {
    const actorId = await verifyAdmin(data.initData);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    const { data: current, error: currentError } = await supabaseAdmin
      .from("orders")
      .select("status")
      .eq("id", data.id)
      .single();
    if (currentError || !current) throw new Error(currentError?.message ?? "Buyurtma topilmadi");

    const patch: TablesUpdate<"orders"> = {};
    if (data.status) patch.status = data.status;
    if (typeof data.admin_note === "string") patch.admin_note = data.admin_note;
    if (data.priority) patch.priority = data.priority;

    const { error } = await supabaseAdmin.from("orders").update(patch).eq("id", data.id);
    if (error) throw new Error(error.message);

    if (data.status && data.status !== current.status) {
      await supabaseAdmin.from("order_status_events").insert({
        order_id: data.id,
        previous_status: current.status,
        new_status: data.status,
        note: data.admin_note ?? "",
        actor_telegram_id: actorId,
      });
    }

    return { ok: true } as const;
  });
