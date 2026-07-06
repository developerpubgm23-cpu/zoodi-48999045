import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useMemo, useState, type ReactNode } from "react";
import { useServerFn } from "@tanstack/react-start";
import { PageShell } from "@/components/zoodi/PageShell";
import { Icon } from "@/components/zoodi/Icon";
import { formatSom } from "@/lib/format";
import { useT, type TKey } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { useTelegramUser, useTelegramInitData, isAdmin } from "@/lib/telegram";
import { verifyTelegramInitData } from "@/lib/telegram-auth.functions";
import { postProductToChannel } from "@/lib/products.functions";
import { PRODUCTS, type Product } from "@/lib/products";
import { productMiniAppUrl } from "@/lib/app-config";
import {
  listAllOrders,
  updateOrderAdmin,
  type OrderPriority,
  type OrderRecord,
  type OrderStatus,
} from "@/lib/orders";

export const Route = createFileRoute("/admin")({
  head: () => ({ meta: [{ title: "Admin Panel — ZOODI" }] }),
  component: AdminPage,
});

const STATUSES: OrderStatus[] = ["pending", "paid", "processing", "shipped", "delivered", "cancelled"];

const STATUS_LABEL_KEYS: Record<OrderStatus, TKey> = {
  pending: "pending_payment",
  paid: "paid",
  processing: "processing",
  shipped: "in_transit",
  delivered: "delivered_label",
  cancelled: "cancelled",
};

function AdminPage() {
  const t = useT();
  const navigate = useNavigate();
  const tgUser = useTelegramUser();
  const initData = useTelegramInitData();
  const verify = useServerFn(verifyTelegramInitData);
  const fetchOrders = useServerFn(listAllOrders);
  const clientAdmin = isAdmin(tgUser);
  const [serverAdmin, setServerAdmin] = useState<boolean | null>(null);
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [filter, setFilter] = useState<OrderStatus | "all">("all");
  const [query, setQuery] = useState("");

  useEffect(() => {
    if (!clientAdmin || !initData) return;
    let cancelled = false;
    verify({ data: { initData } })
      .then((result) => {
        if (!cancelled) setServerAdmin(result.ok && result.isAdmin);
      })
      .catch(() => {
        if (!cancelled) setServerAdmin(false);
      });
    return () => {
      cancelled = true;
    };
  }, [clientAdmin, initData, verify]);

  const refresh = async () => {
    if (!serverAdmin || !initData) return;
    const rows = await fetchOrders({ data: { initData } });
    setOrders(rows);
  };

  useEffect(() => {
    if (!serverAdmin || !initData) return;
    let active = true;
    const load = async () => {
      try {
        const rows = await fetchOrders({ data: { initData } });
        if (active) setOrders(rows);
      } catch (error) {
        console.error(error);
      }
    };
    load();
    const interval = window.setInterval(load, 10000);
    return () => {
      active = false;
      window.clearInterval(interval);
    };
  }, [fetchOrders, initData, serverAdmin]);

  const stats = useMemo(() => {
    const today = new Date().toDateString();
    return {
      all: orders.length,
      today: orders.filter((order) => new Date(order.created_at).toDateString() === today).length,
      revenue: orders.filter((order) => order.status !== "cancelled").reduce((sum, order) => sum + order.total, 0),
      urgent: orders.filter((order) => order.priority === "urgent").length,
    };
  }, [orders]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return orders.filter((order) => {
      const matchesStatus = filter === "all" || order.status === filter;
      const searchable = [order.id, order.customer_name, order.phone, order.telegram_username ?? "", order.address]
        .join(" ")
        .toLowerCase();
      return matchesStatus && (!q || searchable.includes(q));
    });
  }, [filter, orders, query]);

  if (!tgUser) return <StateScreen title={t("admin_panel")} text={t("loading")} />;

  if (!clientAdmin) {
    return (
      <PageShell topVariant="back" topTitle={t("admin_panel")}>
        <div className="px-margin-main py-16 text-center">
          <Icon name="lock" style={{ fontSize: 48 }} className="text-on-surface-variant" />
          <p className="mt-4 text-on-surface-variant">Access denied</p>
          <button
            type="button"
            onClick={() => navigate({ to: "/profile" })}
            className="mt-4 rounded-xl bg-primary px-6 py-3 text-on-primary"
          >
            {t("back")}
          </button>
        </div>
      </PageShell>
    );
  }

  if (serverAdmin === null) return <StateScreen title={t("admin_panel")} text={t("loading")} />;
  if (serverAdmin === false) return <StateScreen title={t("admin_panel")} icon="lock" text="Verification failed" />;

  const [tab, setTab] = useState<"orders" | "products">("orders");

  return (
    <PageShell topVariant="back" topTitle={t("admin_panel")}>
      <div className="space-y-stack-lg px-margin-main py-stack-md">

        <div className="flex gap-2">
          <TabPill active={tab === "orders"} onClick={() => setTab("orders")} icon="receipt_long">
            Buyurtmalar
          </TabPill>
          <TabPill active={tab === "products"} onClick={() => setTab("products")} icon="inventory_2">
            Mahsulotlar
          </TabPill>
        </div>

        {tab === "orders" && (
          <>
            <section className="grid grid-cols-2 gap-2">
              <Stat icon="receipt_long" label={t("all_orders")} value={stats.all} />
              <Stat icon="today" label={t("today_orders")} value={stats.today} />
              <Stat icon="payments" label={t("revenue")} value={formatSom(stats.revenue)} />
              <Stat icon="priority_high" label={t("urgent")} value={stats.urgent} />
            </section>

            <label className="relative block">
              <Icon name="search" className="absolute left-3 top-1/2 -translate-y-1/2 text-on-surface-variant" />
              <input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder={t("search_orders")}
                className="w-full rounded-xl border border-outline-variant bg-pure-white py-3 pl-11 pr-4 text-sm text-on-surface focus:border-primary focus:outline-none"
              />
            </label>

            <div className="no-scrollbar flex gap-2 overflow-x-auto pb-2">
              <FilterPill active={filter === "all"} onClick={() => setFilter("all")}>{t("all")}</FilterPill>
              {STATUSES.map((status) => (
                <FilterPill key={status} active={filter === status} onClick={() => setFilter(status)}>
                  {t(STATUS_LABEL_KEYS[status])}
                </FilterPill>
              ))}
            </div>

            <div className="space-y-3">
              {filtered.map((order) => (
                <AdminOrderCard key={order.id} initData={initData} order={order} onSaved={refresh} />
              ))}
              {filtered.length === 0 && (
                <div className="rounded-xl border border-outline-variant bg-pure-white p-8 text-center text-on-surface-variant">
                  {t("no_orders_yet")}
                </div>
              )}
            </div>
          </>
        )}

        {tab === "products" && (
          <div className="space-y-3">
            {PRODUCTS.map((p) => (
              <AdminProductCard key={p.id} product={p} initData={initData} />
            ))}
          </div>
        )}
      </div>
    </PageShell>
  );
}

function TabPill({
  active, onClick, icon, children,
}: { active: boolean; onClick: () => void; icon: string; children: ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "flex flex-1 items-center justify-center gap-2 rounded-xl px-3 py-2.5 text-sm font-semibold transition-colors active:scale-95",
        active ? "bg-primary text-on-primary" : "bg-surface-container-high text-on-surface",
      )}
    >
      <Icon name={icon} style={{ fontSize: 18 }} />
      {children}
    </button>
  );
}

function AdminProductCard({ product, initData }: { product: Product; initData: string }) {
  const postFn = useServerFn(postProductToChannel);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState<string | null>(null);
  const url = productMiniAppUrl(product.id);

  const copyUrl = async () => {
    try {
      await navigator.clipboard.writeText(url);
      setStatus("Havola nusxalandi");
      setTimeout(() => setStatus(null), 2000);
    } catch {
      setStatus("Nusxalab bo'lmadi");
    }
  };

  const post = async () => {
    if (!initData) return;
    setBusy(true);
    setStatus(null);
    try {
      await postFn({ data: { initData, productId: product.id } });
      setStatus("✅ Kanalga yuborildi");
    } catch (e) {
      setStatus(e instanceof Error ? e.message : "Xatolik");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="rounded-xl border border-outline-variant bg-pure-white p-3 shadow-sm">
      <div className="flex gap-3">
        <img src={product.images[0]} alt={product.title} className="h-16 w-16 rounded-lg object-cover" />
        <div className="min-w-0 flex-1">
          <p className="line-clamp-1 font-bold text-on-surface">{product.title}</p>
          <p className="text-sm text-primary">{formatSom(product.price)}</p>
          <p className="mt-1 line-clamp-1 break-all text-xs text-on-surface-variant">{url}</p>
        </div>
      </div>
      <div className="mt-3 flex gap-2">
        <button
          type="button"
          onClick={copyUrl}
          className="flex flex-1 items-center justify-center gap-1 rounded-xl bg-surface-container-high px-3 py-2 text-xs font-semibold text-on-surface active:scale-95"
        >
          <Icon name="link" style={{ fontSize: 16 }} /> Havola
        </button>
        <button
          type="button"
          onClick={post}
          disabled={busy}
          className="flex flex-1 items-center justify-center gap-1 rounded-xl bg-primary px-3 py-2 text-xs font-bold text-on-primary disabled:opacity-50 active:scale-95"
        >
          <Icon name="send" style={{ fontSize: 16 }} /> {busy ? "..." : "Kanalga yuborish"}
        </button>
      </div>
      {status && <p className="mt-2 text-center text-xs text-on-surface-variant">{status}</p>}
    </div>
  );
}


function StateScreen({ title, text, icon }: { title: string; text: string; icon?: string }) {
  return (
    <PageShell topVariant="back" topTitle={title}>
      <div className="px-margin-main py-16 text-center text-on-surface-variant">
        {icon && <Icon name={icon} style={{ fontSize: 48 }} className="mb-4" />}
        {text}
      </div>
    </PageShell>
  );
}

function Stat({ icon, label, value }: { icon: string; label: string; value: number | string }) {
  return (
    <div className="rounded-xl border border-outline-variant bg-pure-white p-3">
      <div className="mb-2 flex items-center gap-2 text-on-surface-variant">
        <Icon name={icon} style={{ fontSize: 18 }} />
        <p className="text-xs">{label}</p>
      </div>
      <p className="font-headline-md text-headline-md text-primary">{value}</p>
    </div>
  );
}

function FilterPill({ active, onClick, children }: { active: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "whitespace-nowrap rounded-full px-4 py-2 text-sm font-semibold transition-colors active:scale-95",
        active ? "bg-primary text-on-primary" : "bg-surface-container-high text-on-surface",
      )}
    >
      {children}
    </button>
  );
}

function AdminOrderCard({
  initData,
  order,
  onSaved,
}: {
  initData: string;
  order: OrderRecord;
  onSaved: () => Promise<void>;
}) {
  const t = useT();
  const saveOrder = useServerFn(updateOrderAdmin);
  const [status, setStatus] = useState<OrderStatus>(order.status);
  const [priority, setPriority] = useState<OrderPriority>(order.priority);
  const [note, setNote] = useState(order.admin_note);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setStatus(order.status);
    setPriority(order.priority);
    setNote(order.admin_note);
  }, [order.admin_note, order.priority, order.status]);

  const dirty = status !== order.status || priority !== order.priority || note !== order.admin_note;

  const save = async () => {
    if (!dirty) return;
    setSaving(true);
    try {
      await saveOrder({ data: { initData, id: order.id, status, priority, admin_note: note } });
      await onSaved();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="rounded-xl border border-outline-variant bg-pure-white p-4 shadow-sm">
      <div className="flex items-start justify-between gap-3 border-b border-surface-variant pb-3">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <p className="font-label-lg text-label-lg text-on-surface">#{order.id.slice(0, 8).toUpperCase()}</p>
            {order.priority === "urgent" && (
              <span className="rounded-full bg-error-container px-2 py-0.5 text-xs font-bold text-on-error-container">
                {t("urgent")}
              </span>
            )}
          </div>
          <p className="font-label-sm text-label-sm text-on-surface-variant">
            {new Date(order.created_at).toLocaleString("ru-RU")}
          </p>
        </div>
        <p className="font-headline-md text-headline-md whitespace-nowrap text-primary">{formatSom(order.total)}</p>
      </div>

      <div className="grid gap-3 border-b border-surface-variant py-3 text-sm">
        <InfoBlock
          icon="person"
          title={t("customer_info")}
          lines={[
            order.customer_name,
            `${order.phone}${order.telegram_username ? ` · @${order.telegram_username}` : ""}`,
            order.telegram_id ? `Telegram ID: ${order.telegram_id}` : "",
          ]}
        />
        <InfoBlock
          icon="local_shipping"
          title={t("delivery_info")}
          lines={[t(order.delivery_method === "courier" ? "courier" : "self_pickup"), order.address, order.comment]}
        />
      </div>

      <div className="my-3 space-y-1">
        <p className="text-xs font-bold uppercase text-on-surface-variant">{t("order_items")}</p>
        {order.items.map((item) => (
          <div key={item.productId} className="flex justify-between text-sm">
            <span className="line-clamp-1 text-on-surface">{item.title} × {item.quantity}</span>
            <span className="ml-2 whitespace-nowrap text-on-surface-variant">
              {formatSom(item.price * item.quantity)}
            </span>
          </div>
        ))}
      </div>

      <div className="flex flex-wrap items-center gap-2 border-t border-surface-variant pt-3">
        <span className="text-xs text-on-surface-variant">{t("payment_method")}:</span>
        <span className="rounded-full bg-surface-container-high px-2 py-1 text-xs font-semibold">
          {order.payment_method}
        </span>
        {order.payment_url && (
          <a href={order.payment_url} target="_blank" rel="noreferrer" className="text-xs text-primary underline">
            {t("open_payment")}
          </a>
        )}
      </div>

      <div className="mt-3 grid gap-3 border-t border-surface-variant pt-3">
        <div className="grid grid-cols-2 gap-2">
          <label className="text-sm">
            <span className="block text-xs text-on-surface-variant">{t("change_status")}</span>
            <select
              value={status}
              onChange={(event) => setStatus(event.target.value as OrderStatus)}
              className="mt-1 w-full rounded-xl border border-outline-variant bg-surface-container-low px-3 py-2 text-sm focus:border-primary focus:outline-none"
            >
              {STATUSES.map((item) => (
                <option key={item} value={item}>{t(STATUS_LABEL_KEYS[item])}</option>
              ))}
            </select>
          </label>
          <label className="text-sm">
            <span className="block text-xs text-on-surface-variant">{t("priority")}</span>
            <select
              value={priority}
              onChange={(event) => setPriority(event.target.value as OrderPriority)}
              className="mt-1 w-full rounded-xl border border-outline-variant bg-surface-container-low px-3 py-2 text-sm focus:border-primary focus:outline-none"
            >
              <option value="normal">{t("normal")}</option>
              <option value="urgent">{t("urgent")}</option>
            </select>
          </label>
        </div>
        <label className="text-sm">
          <span className="block text-xs text-on-surface-variant">{t("admin_note")}</span>
          <textarea
            value={note}
            onChange={(event) => setNote(event.target.value)}
            rows={2}
            maxLength={500}
            className="mt-1 w-full resize-none rounded-xl border border-outline-variant bg-surface-container-low px-3 py-2 text-sm focus:border-primary focus:outline-none"
          />
        </label>
        <button
          type="button"
          onClick={save}
          disabled={saving || !dirty}
          className="rounded-xl bg-primary px-4 py-2 text-sm font-bold text-on-primary disabled:opacity-50"
        >
          {saving ? t("loading") : t("save_changes")}
        </button>
      </div>
    </div>
  );
}

function InfoBlock({ icon, title, lines }: { icon: string; title: string; lines: string[] }) {
  return (
    <div className="flex gap-2">
      <Icon name={icon} className="mt-0.5 text-primary" style={{ fontSize: 18 }} />
      <div>
        <p className="text-xs font-bold uppercase text-on-surface-variant">{title}</p>
        {lines.filter(Boolean).map((line) => (
          <p key={line} className="text-on-surface">{line}</p>
        ))}
      </div>
    </div>
  );
}
