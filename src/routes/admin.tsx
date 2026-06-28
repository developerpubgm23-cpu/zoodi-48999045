import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { PageShell } from "@/components/zoodi/PageShell";
import { Icon } from "@/components/zoodi/Icon";
import { formatSom } from "@/lib/format";
import { useT, type TKey } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { useTelegramUser, useTelegramInitData, isAdmin } from "@/lib/telegram";
import { verifyTelegramInitData } from "@/lib/telegram-auth.functions";
import {
  subscribeAllOrders,
  updateOrder,
  type OrderRecord,
  type OrderStatus,
} from "@/lib/orders";

export const Route = createFileRoute("/admin")({
  head: () => ({ meta: [{ title: "Admin Panel — ZOODI" }] }),
  component: AdminPage,
});

const STATUSES: OrderStatus[] = ["pending", "paid", "shipped", "delivered", "cancelled"];

const STATUS_LABEL_KEYS: Record<OrderStatus, TKey> = {
  pending: "pending_payment",
  paid: "paid",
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
  const clientAdmin = isAdmin(tgUser);
  // Server-side cryptographic verification of Telegram initData. Until it
  // returns ok, we don't subscribe to orders — prevents spoofed admin access.
  const [serverAdmin, setServerAdmin] = useState<boolean | null>(null);
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [filter, setFilter] = useState<OrderStatus | "all">("all");

  useEffect(() => {
    if (!clientAdmin || !initData) return;
    let cancelled = false;
    verify({ data: { initData } })
      .then((r) => {
        if (!cancelled) setServerAdmin(r.ok && r.isAdmin);
      })
      .catch(() => {
        if (!cancelled) setServerAdmin(false);
      });
    return () => {
      cancelled = true;
    };
  }, [clientAdmin, initData, verify]);

  useEffect(() => {
    if (!serverAdmin) return;
    const unsub = subscribeAllOrders(setOrders);
    return () => unsub();
  }, [serverAdmin]);

  // Wait for Telegram user to load
  if (!tgUser) {
    return (
      <PageShell topVariant="back" topTitle={t("admin_panel")}>
        <div className="px-margin-main py-16 text-center text-on-surface-variant">
          {t("loading")}
        </div>
      </PageShell>
    );
  }

  // Client-side gate first; if not even the configured ID, deny immediately.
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

  // Waiting for cryptographic verification of Telegram initData.
  if (serverAdmin === null) {
    return (
      <PageShell topVariant="back" topTitle={t("admin_panel")}>
        <div className="px-margin-main py-16 text-center text-on-surface-variant">
          {t("loading")}
        </div>
      </PageShell>
    );
  }

  if (serverAdmin === false) {
    return (
      <PageShell topVariant="back" topTitle={t("admin_panel")}>
        <div className="px-margin-main py-16 text-center">
          <Icon name="lock" style={{ fontSize: 48 }} className="text-on-surface-variant" />
          <p className="mt-4 text-on-surface-variant">Verification failed</p>
        </div>
      </PageShell>
    );
  }


  const filtered = filter === "all" ? orders : orders.filter((o) => o.status === filter);

  return (
    <PageShell topVariant="back" topTitle={t("admin_panel")}>
      <div className="space-y-stack-lg px-margin-main py-stack-md">
        <section className="grid grid-cols-3 gap-2">
          <Stat label={t("all_orders")} value={orders.length} />
          <Stat label={t("pending")} value={orders.filter((o) => o.status === "pending").length} />
          <Stat label={t("delivered")} value={orders.filter((o) => o.status === "delivered").length} />
        </section>

        <div className="no-scrollbar flex gap-2 overflow-x-auto pb-2">
          <FilterPill active={filter === "all"} onClick={() => setFilter("all")}>{t("all")}</FilterPill>
          {STATUSES.map((s) => (
            <FilterPill key={s} active={filter === s} onClick={() => setFilter(s)}>
              {t(STATUS_LABEL_KEYS[s])}
            </FilterPill>
          ))}
        </div>

        <div className="space-y-3">
          {filtered.map((order) => (
            <AdminOrderCard key={order.id} order={order} />
          ))}
          {filtered.length === 0 && (
            <div className="rounded-xl border border-outline-variant bg-pure-white p-8 text-center text-on-surface-variant">
              {t("no_orders_yet")}
            </div>
          )}
        </div>
      </div>
    </PageShell>
  );
}

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-xl border border-outline-variant bg-pure-white p-3 text-center">
      <p className="text-xs text-on-surface-variant">{label}</p>
      <p className="font-headline-md text-headline-md text-primary">{value}</p>
    </div>
  );
}

function FilterPill({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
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

function AdminOrderCard({ order }: { order: OrderRecord }) {
  const t = useT();
  const [status, setStatus] = useState<OrderStatus>(order.status);
  const [saving, setSaving] = useState(false);

  useEffect(() => setStatus(order.status), [order.status]);

  const save = async () => {
    if (!order.id || status === order.status) return;
    setSaving(true);
    try {
      await updateOrder(order.id, { status });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="rounded-xl border border-outline-variant bg-pure-white p-4 shadow-sm">
      <div className="flex items-start justify-between border-b border-surface-variant pb-3">
        <div>
          <p className="font-label-lg text-label-lg text-on-surface">
            #{order.id?.slice(0, 8).toUpperCase()}
          </p>
          <p className="font-label-sm text-label-sm text-on-surface-variant">
            {t("customer")}: {order.customer_name}
          </p>
          <p className="font-label-sm text-label-sm text-on-surface-variant">
            {order.phone} {order.username ? `· @${order.username}` : ""}
          </p>
          {order.address && (
            <p className="font-label-sm text-label-sm text-on-surface-variant">
              {order.address}
            </p>
          )}
        </div>
        <p className="font-headline-md text-headline-md text-primary">
          {formatSom(order.total)}
        </p>
      </div>

      <div className="my-3 space-y-1">
        {order.items.map((it) => (
          <div key={it.productId} className="flex justify-between text-sm">
            <span className="line-clamp-1 text-on-surface">{it.title} × {it.quantity}</span>
            <span className="ml-2 whitespace-nowrap text-on-surface-variant">
              {formatSom(it.price * it.quantity)}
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
          <a
            href={order.payment_url}
            target="_blank"
            rel="noreferrer"
            className="text-xs text-primary underline"
          >
            {t("open_payment")}
          </a>
        )}
      </div>

      <div className="mt-3 flex items-end gap-2 border-t border-surface-variant pt-3">
        <label className="flex-1 text-sm">
          <span className="block text-xs text-on-surface-variant">{t("change_status")}</span>
          <select
            value={status}
            onChange={(e) => setStatus(e.target.value as OrderStatus)}
            className="mt-1 w-full rounded-xl border border-outline-variant bg-surface-container-low px-3 py-2 text-sm focus:border-primary focus:outline-none"
          >
            {STATUSES.map((s) => (
              <option key={s} value={s}>
                {t(STATUS_LABEL_KEYS[s])}
              </option>
            ))}
          </select>
        </label>
        <button
          type="button"
          onClick={save}
          disabled={saving || status === order.status}
          className="rounded-xl bg-primary px-4 py-2 text-sm font-bold text-on-primary disabled:opacity-50"
        >
          {t("update")}
        </button>
      </div>
    </div>
  );
}
