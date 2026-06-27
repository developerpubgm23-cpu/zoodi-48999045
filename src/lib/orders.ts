// Firestore client helpers for orders
import {
  collection,
  doc,
  addDoc,
  getDoc,
  getDocs,
  query,
  where,
  orderBy,
  updateDoc,
  serverTimestamp,
  onSnapshot,
  type Unsubscribe,
} from "firebase/firestore";
import { db } from "./firebase";

export type OrderStatus = "pending" | "paid" | "shipped" | "delivered" | "cancelled";
export type PaymentMethod = "cash" | "click" | "payme";
export type DeliveryMethod = "courier" | "self_pickup";

export interface OrderItem {
  productId: string;
  title: string;
  image: string;
  price: number;
  quantity: number;
}

export interface OrderRecord {
  id?: string;
  telegram_id: number | null;
  username: string | null;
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
  payment_url?: string | null;
  inpay_invoice_id?: string | null;
  created_at?: unknown;
  updated_at?: unknown;
}

const COL = "orders";

export async function createOrder(order: Omit<OrderRecord, "id" | "created_at" | "updated_at">): Promise<string> {
  const ref = await addDoc(collection(db(), COL), {
    ...order,
    created_at: serverTimestamp(),
    updated_at: serverTimestamp(),
  });
  return ref.id;
}

export async function updateOrder(id: string, patch: Partial<OrderRecord>): Promise<void> {
  await updateDoc(doc(db(), COL, id), { ...patch, updated_at: serverTimestamp() });
}

export async function getOrder(id: string): Promise<OrderRecord | null> {
  const snap = await getDoc(doc(db(), COL, id));
  if (!snap.exists()) return null;
  return { id: snap.id, ...(snap.data() as Omit<OrderRecord, "id">) };
}

export async function listOrdersByTelegramId(telegramId: number): Promise<OrderRecord[]> {
  const q = query(
    collection(db(), COL),
    where("telegram_id", "==", telegramId),
    orderBy("created_at", "desc"),
  );
  const snap = await getDocs(q);
  return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<OrderRecord, "id">) }));
}

export function subscribeAllOrders(cb: (orders: OrderRecord[]) => void): Unsubscribe {
  const q = query(collection(db(), COL), orderBy("created_at", "desc"));
  return onSnapshot(q, (snap) => {
    cb(snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<OrderRecord, "id">) })));
  });
}

export function subscribeOrdersByTelegramId(
  telegramId: number,
  cb: (orders: OrderRecord[]) => void,
): Unsubscribe {
  const q = query(
    collection(db(), COL),
    where("telegram_id", "==", telegramId),
    orderBy("created_at", "desc"),
  );
  return onSnapshot(q, (snap) => {
    cb(snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<OrderRecord, "id">) })));
  });
}
