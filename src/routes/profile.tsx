import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useMemo, useRef, useState } from "react";
import { PageShell } from "@/components/zoodi/PageShell";
import { Icon } from "@/components/zoodi/Icon";
import { formatSom } from "@/lib/format";
import { useT, type TKey, setLang, useLang, type Lang } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { useTelegramUser, useTelegramInitData, isAdmin } from "@/lib/telegram";
import {
  listOrdersByTelegramId,
  type OrderRecord,
  type OrderStatus,
} from "@/lib/orders";
import { useServerFn } from "@tanstack/react-start";
import { askGroq, type ChatMsg } from "@/lib/ai.functions";
import { setThemeMode, useDarkMode } from "@/lib/theme";

const STATUS_LABEL_KEYS: Record<OrderStatus, TKey> = {
  pending: "pending_payment",
  paid: "paid",
  processing: "processing",
  shipped: "in_transit",
  delivered: "delivered_label",
  cancelled: "cancelled",
};

const STATUS_CLASS: Record<OrderStatus, string> = {
  pending: "bg-secondary-container text-on-secondary-container",
  paid: "bg-primary-fixed text-primary",
  processing: "bg-tertiary-fixed text-on-tertiary-fixed",
  shipped: "bg-tertiary-container text-on-tertiary",
  delivered: "bg-primary-fixed text-primary",
  cancelled: "bg-surface-container-high text-on-surface-variant",
};

export const Route = createFileRoute("/profile")({
  head: () => ({ meta: [{ title: "Profil — ZOODI" }] }),
  component: ProfilePage,
});

type SheetKind = null | "ai" | "settings";
type TabKind = "pending" | "shipped" | "delivered";

function ProfilePage() {
  const t = useT();
  const tgUser = useTelegramUser();
  const initData = useTelegramInitData();
  const admin = isAdmin(tgUser);
  const fetchOrders = useServerFn(listOrdersByTelegramId);
  const [tab, setTab] = useState<TabKind>("pending");
  const [sheet, setSheet] = useState<SheetKind>(null);
  const [orders, setOrders] = useState<OrderRecord[]>([]);

  useEffect(() => {
    if (!tgUser?.id || !initData) {
      setOrders([]);
      return;
    }
    let active = true;
    const load = async () => {
      try {
        const rows = await fetchOrders({ data: { telegramId: tgUser.id, initData } });
        if (active) setOrders(rows);
      } catch (error) {
        console.error(error);
        if (active) setOrders([]);
      }
    };
    load();
    const interval = window.setInterval(load, 15000);
    return () => {
      active = false;
      window.clearInterval(interval);
    };
  }, [fetchOrders, initData, tgUser?.id]);

  const counts = useMemo(() => {
    const pending = orders.filter((o) => o.status === "pending" || o.status === "paid" || o.status === "processing").length;
    const shipped = orders.filter((o) => o.status === "shipped").length;
    const delivered = orders.filter((o) => o.status === "delivered").length;
    return { pending, shipped, delivered };
  }, [orders]);

  const tabs: { id: TabKind; labelKey: TKey; count: number }[] = [
    { id: "pending", labelKey: "pending", count: counts.pending },
    { id: "shipped", labelKey: "shipped", count: counts.shipped },
    { id: "delivered", labelKey: "delivered", count: counts.delivered },
  ];

  const visibleOrders = orders.filter((o) => {
    if (tab === "pending") return o.status === "pending" || o.status === "paid" || o.status === "processing";
    return o.status === tab;
  });

  // Cashback is bundled inside the physical package as a promo code — only
  // realised once the order is actually delivered.
  const deliveredSpent = orders
    .filter((o) => o.status === "delivered")
    .reduce((s, o) => s + o.total, 0);
  const cashback = Math.round(deliveredSpent * 0.02);

  const fullName = tgUser
    ? `${tgUser.first_name}${tgUser.last_name ? " " + tgUser.last_name : ""}`
    : t("guest_user");
  const initial = (tgUser?.first_name?.[0] ?? "G").toUpperCase();

  return (
    <PageShell>
      <div className="space-y-stack-lg px-margin-main pt-stack-md">
        <section className="relative overflow-hidden rounded-xl border border-outline-variant bg-pure-white p-stack-md shadow-lg">
          <div className="gap-stack-md relative z-10 flex items-center">
            <div className="h-20 w-20 overflow-hidden rounded-full border-4 border-primary-fixed bg-surface-container">
              {tgUser?.photo_url ? (
                <img src={tgUser.photo_url} alt={fullName} className="h-full w-full object-cover" />
              ) : (
                <div
                  className="flex h-full w-full items-center justify-center bg-primary-container text-2xl font-bold text-on-primary-container"
                  aria-label="Avatar"
                >
                  {initial}
                </div>
              )}
            </div>
            <div className="flex-1">
              <h1 className="font-headline-md text-headline-md text-on-surface">{fullName}</h1>
              <p className="font-label-sm text-label-sm text-on-surface-variant">
                {tgUser?.username ? `@${tgUser.username}` : t("sign_in_telegram")}
              </p>
              {admin && (
                <div className="text-label-sm font-label-lg mt-2 inline-flex items-center rounded-full bg-primary px-3 py-1 text-on-primary">
                  {t("admin_panel")}
                </div>
              )}
              {!admin && tgUser && (
                <div className="text-label-sm font-label-lg mt-2 inline-flex items-center rounded-full bg-primary-fixed px-3 py-1 text-primary">
                  ID: {tgUser.id}
                </div>
              )}
            </div>
            <button
              type="button"
              onClick={() => setSheet("settings")}
              className="rounded-full p-2 transition-colors hover:bg-surface-container"
              aria-label={t("settings")}
            >
              <Icon name="settings" className="text-on-surface-variant" />
            </button>
          </div>
          <div className="absolute -right-10 -top-10 h-40 w-40 rounded-full bg-primary/10 blur-3xl" />
        </section>

        <div className="gap-stack-sm grid grid-cols-2">
          <div className="flex flex-col justify-between rounded-xl border border-outline-variant bg-pure-white p-4 shadow-sm">
            <span className="font-label-sm text-label-sm text-on-surface-variant">
              {t("total_earnings")}
            </span>
            <span className="font-headline-md text-headline-md mt-1 text-primary">
              {formatSom(cashback)}
            </span>
          </div>
          <div className="flex flex-col justify-between rounded-xl border border-outline-variant bg-pure-white p-4 shadow-sm">
            <span className="font-label-sm text-label-sm text-on-surface-variant">
              {t("my_orders")}
            </span>
            <span className="font-headline-md text-headline-md mt-1 text-tertiary">
              {orders.length}
            </span>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => setSheet("ai")}
            className="flex items-center gap-3 rounded-xl border border-outline-variant bg-pure-white p-4 shadow-sm transition-transform active:scale-95"
          >
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary-fixed text-primary">
              <Icon name="smart_toy" />
            </div>
            <span className="font-label-lg text-label-lg text-on-surface">{t("ai_support")}</span>
          </button>
          <button
            type="button"
            onClick={() => setSheet("settings")}
            className="flex items-center gap-3 rounded-xl border border-outline-variant bg-pure-white p-4 shadow-sm transition-transform active:scale-95"
          >
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary-fixed text-primary">
              <Icon name="settings" />
            </div>
            <span className="font-label-lg text-label-lg text-on-surface">{t("settings")}</span>
          </button>
        </div>

        <section>
          <div className="mb-stack-sm flex items-center justify-between px-1">
            <h2 className="font-headline-md text-headline-md">{t("my_orders")}</h2>
          </div>
          <div className="no-scrollbar flex gap-2 overflow-x-auto pb-2">
            {tabs.map((tb) => (
              <button
                key={tb.id}
                type="button"
                onClick={() => setTab(tb.id)}
                className={cn(
                  "font-label-lg text-label-lg whitespace-nowrap rounded-full px-5 py-2.5 transition-transform active:scale-95",
                  tab === tb.id
                    ? "bg-primary text-on-primary"
                    : "bg-surface-container-high text-on-surface",
                )}
              >
                {t(tb.labelKey)} ({tb.count})
              </button>
            ))}
          </div>

          <div className="mt-4 space-y-4">
            {visibleOrders.map((order) => (
              <div
                key={order.id}
                className="rounded-xl border border-outline-variant bg-pure-white p-4 shadow-sm"
              >
                <div className="mb-3 flex items-start justify-between border-b border-surface-variant pb-3">
                  <div>
                    <p className="font-label-lg text-label-lg text-on-surface">
                      {t("order")} #{order.id?.slice(0, 6).toUpperCase()}
                    </p>
                    <p className="font-label-sm text-label-sm text-on-surface-variant">
                      {order.customer_name}
                    </p>
                  </div>
                  <span
                    className={cn(
                      "text-label-sm font-label-lg rounded-full px-3 py-1",
                      STATUS_CLASS[order.status],
                    )}
                  >
                    {t(STATUS_LABEL_KEYS[order.status])}
                  </span>
                </div>
                <div className="space-y-2">
                  {order.items.slice(0, 2).map((it) => (
                    <div key={it.productId} className="flex gap-3">
                      <div className="h-14 w-14 flex-shrink-0 overflow-hidden rounded-lg bg-surface-container-low">
                        <img src={it.image} alt={it.title} className="h-full w-full object-cover" />
                      </div>
                      <div className="flex flex-1 items-center justify-between">
                        <div>
                          <p className="font-body-md text-body-md line-clamp-1">{it.title}</p>
                          <p className="font-label-sm text-label-sm text-on-surface-variant">x{it.quantity}</p>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
                <div className="mt-3 flex items-center justify-between border-t border-surface-variant pt-3">
                  <span className="font-label-sm text-label-sm text-on-surface-variant">{t("total")}</span>
                  <span className="font-headline-md text-headline-md text-primary">
                    {formatSom(order.total)}
                  </span>
                </div>
                {order.payment_url && order.status === "pending" && (
                  <a
                    href={order.payment_url}
                    target="_blank"
                    rel="noreferrer"
                    className="mt-3 block w-full rounded-lg bg-primary py-2 text-center font-bold text-on-primary"
                  >
                    {t("open_payment")}
                  </a>
                )}
              </div>
            ))}
            {visibleOrders.length === 0 && (
              <div className="rounded-xl border border-outline-variant bg-pure-white p-8 text-center text-on-surface-variant">
                {t("no_orders_yet")}
              </div>
            )}
          </div>
        </section>

        <section className="space-y-stack-sm">
          <h2 className="font-headline-md text-headline-md px-1">{t("settings_tools")}</h2>
          <div className="divide-y divide-surface-variant overflow-hidden rounded-xl border border-outline-variant bg-pure-white shadow-sm">
            <RowItem
              icon="local_shipping"
              label={t("direct_order")}
              badge={t("soon")}
            />
            {admin && (
              <Link
                to="/admin"
                className="group flex w-full items-center justify-between p-4 transition-colors hover:bg-surface-container-low"
              >
                <div className="flex items-center gap-3">
                  <div className="rounded-lg bg-primary p-2 text-on-primary transition-transform group-hover:scale-110">
                    <Icon name="admin_panel_settings" />
                  </div>
                  <span className="font-body-lg text-body-lg">{t("admin_panel")}</span>
                </div>
                <Icon name="chevron_right" className="text-outline" />
              </Link>
            )}
            <button
              type="button"
              onClick={() => setSheet("ai")}
              className="group flex w-full items-center justify-between p-4 transition-colors hover:bg-surface-container-low"
            >
              <div className="flex items-center gap-3">
                <div className="rounded-lg bg-primary-fixed p-2 text-primary transition-transform group-hover:scale-110">
                  <Icon name="smart_toy" />
                </div>
                <span className="font-body-lg text-body-lg">{t("ai_support")}</span>
              </div>
              <Icon name="chevron_right" className="text-outline" />
            </button>
            <button
              type="button"
              onClick={() => setSheet("settings")}
              className="group flex w-full items-center justify-between p-4 transition-colors hover:bg-surface-container-low"
            >
              <div className="flex items-center gap-3">
                <div className="rounded-lg bg-primary-fixed p-2 text-primary transition-transform group-hover:scale-110">
                  <Icon name="settings" />
                </div>
                <span className="font-body-lg text-body-lg">{t("settings")}</span>
              </div>
              <Icon name="chevron_right" className="text-outline" />
            </button>
          </div>
        </section>
      </div>

      {sheet && (
        <BottomSheet onClose={() => setSheet(null)}>
          {sheet === "ai" ? (
            <AISupportPanel onClose={() => setSheet(null)} />
          ) : (
            <SettingsPanel onClose={() => setSheet(null)} />
          )}
        </BottomSheet>
      )}
    </PageShell>
  );
}

function RowItem({ icon, label, badge }: { icon: string; label: string; badge?: string }) {
  return (
    <div className="flex w-full items-center justify-between p-4">
      <div className="flex items-center gap-3">
        <div className="rounded-lg bg-surface-container-high p-2 text-on-surface-variant">
          <Icon name={icon} />
        </div>
        <span className="font-body-lg text-body-lg text-on-surface">{label}</span>
      </div>
      {badge && (
        <span className="rounded-full bg-tertiary-container px-3 py-1 text-xs font-semibold text-on-tertiary">
          {badge}
        </span>
      )}
    </div>
  );
}

function BottomSheet({ children, onClose }: { children: React.ReactNode; onClose: () => void }) {
  return (
    <div className="fixed inset-0 z-[70] flex items-end justify-center">
      <button
        type="button"
        aria-label="Close"
        onClick={onClose}
        className="absolute inset-0 bg-black/40 backdrop-blur-sm"
      />
      <div className="relative w-full max-w-[480px] animate-in slide-in-from-bottom rounded-t-2xl border-t border-outline-variant bg-pure-white shadow-2xl">
        {children}
      </div>
    </div>
  );
}

function SettingsPanel({ onClose }: { onClose: () => void }) {
  const t = useT();
  const lang = useLang();
  const dark = useDarkMode();
  const [notif, setNotif] = useState(true);
  const [sound, setSound] = useState(true);
  const [vibration, setVibration] = useState(true);
  const [currency, setCurrency] = useState<"UZS" | "USD" | "RUB">("UZS");

  const langs: { code: Lang; label: string }[] = [
    { code: "uz", label: "O'zbek" },
    { code: "ru", label: "Русский" },
    { code: "en", label: "English" },
  ];

  const clearCache = () => {
    try {
      localStorage.removeItem("zoodi-cart-v1");
      localStorage.removeItem("zoodi-fav-v1");
      alert(t("cache_cleared"));
    } catch {}
  };

  const share = async () => {
    try {
      if (navigator.share) {
        await navigator.share({ title: "ZOODI", url: "https://t.me/zoodi_bot" });
      } else {
        await navigator.clipboard.writeText("https://t.me/zoodi_bot");
      }
    } catch {}
  };

  return (
    <div className="space-y-stack-md max-h-[80vh] overflow-y-auto p-5 pb-8">
      <div className="flex items-center justify-between">
        <h2 className="font-headline-md text-headline-md text-on-surface">{t("settings")}</h2>
        <button type="button" onClick={onClose} aria-label={t("close")} className="rounded-full p-2 hover:bg-surface-container">
          <Icon name="close" />
        </button>
      </div>

      <div className="space-y-2">
        <p className="font-label-lg text-label-lg text-on-surface-variant">{t("language")}</p>
        <div className="grid grid-cols-3 gap-2">
          {langs.map((l) => (
            <button
              key={l.code}
              type="button"
              onClick={() => setLang(l.code)}
              className={cn(
                "rounded-xl border px-3 py-3 text-sm font-semibold transition-colors active:scale-95",
                lang === l.code
                  ? "border-primary bg-primary text-on-primary"
                  : "border-outline-variant bg-surface-container-low text-on-surface",
              )}
            >
              {l.label}
            </button>
          ))}
        </div>
      </div>

      <div className="space-y-2">
        <p className="font-label-lg text-label-lg text-on-surface-variant">{t("currency")}</p>
        <div className="grid grid-cols-3 gap-2">
          {(["UZS", "USD", "RUB"] as const).map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => setCurrency(c)}
              className={cn(
                "rounded-xl border px-3 py-3 text-sm font-semibold transition-colors active:scale-95",
                currency === c
                  ? "border-primary bg-primary text-on-primary"
                  : "border-outline-variant bg-surface-container-low text-on-surface",
              )}
            >
              {c}
            </button>
          ))}
        </div>
      </div>

      <ToggleRow icon="dark_mode" label={t("dark_mode")} value={dark} onChange={(next) => setThemeMode(next ? "dark" : "light")} />
      <ToggleRow icon="notifications" label={t("notifications")} value={notif} onChange={setNotif} />
      <ToggleRow icon="volume_up" label={t("sound")} value={sound} onChange={setSound} />
      <ToggleRow icon="vibration" label={t("vibration")} value={vibration} onChange={setVibration} />

      <div className="space-y-2">
        <p className="font-label-lg text-label-lg text-on-surface-variant">{t("quick_actions")}</p>
        <div className="divide-y divide-surface-variant overflow-hidden rounded-xl border border-outline-variant bg-surface-container-low">
          <ActionRow icon="cleaning_services" label={t("clear_cache")} onClick={clearCache} />
          <ActionRow icon="share" label={t("share_app")} onClick={share} />
          <ActionRow icon="star_rate" label={t("rate_us")} onClick={() => window.open("https://t.me/zoodi_bot", "_blank")} />
          <ActionRow icon="send" label={t("telegram_channel")} onClick={() => window.open("https://t.me/zoodi_uz", "_blank")} />
          <ActionRow icon="support_agent" label={t("contact_support")} onClick={() => window.open("https://t.me/zoodi_support", "_blank")} />
          <ActionRow icon="policy" label={t("privacy")} onClick={() => {}} />
          <ActionRow icon="gavel" label={t("terms")} onClick={() => {}} />
          <ActionRow icon="info" label={`${t("about_app")} · ${t("version")} 1.2.0`} onClick={() => {}} />
        </div>
      </div>

      <button
        type="button"
        onClick={onClose}
        className="w-full rounded-xl bg-primary py-3 font-bold text-on-primary active:scale-95"
      >
        {t("save")}
      </button>
    </div>
  );
}

function ActionRow({ icon, label, onClick }: { icon: string; label: string; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex w-full items-center justify-between p-3 text-left transition-colors hover:bg-surface-container"
    >
      <div className="flex items-center gap-3">
        <div className="rounded-lg bg-primary-fixed p-2 text-primary">
          <Icon name={icon} />
        </div>
        <span className="font-body-lg text-body-lg text-on-surface">{label}</span>
      </div>
      <Icon name="chevron_right" className="text-outline" />
    </button>
  );
}

function ToggleRow({ icon, label, value, onChange }: { icon: string; label: string; value: boolean; onChange: (v: boolean) => void }) {
  return (
    <div className="flex items-center justify-between rounded-xl border border-outline-variant bg-surface-container-low p-3">
      <div className="flex items-center gap-3">
        <div className="rounded-lg bg-primary-fixed p-2 text-primary">
          <Icon name={icon} />
        </div>
        <span className="font-body-lg text-body-lg text-on-surface">{label}</span>
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={value}
        onClick={() => onChange(!value)}
        className={cn(
          "relative h-7 w-12 rounded-full transition-colors",
          value ? "bg-primary" : "bg-outline-variant",
        )}
      >
        <span
          className={cn(
            "absolute top-0.5 h-6 w-6 rounded-full bg-white shadow-md transition-all",
            value ? "left-5" : "left-0.5",
          )}
        />
      </button>
    </div>
  );
}

interface Message {
  role: "user" | "assistant";
  text: string;
}

function AISupportPanel({ onClose }: { onClose: () => void }) {
  const t = useT();
  const [messages, setMessages] = useState<Message[]>([
    { role: "assistant", text: t("ai_greeting") },
  ]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const callGroq = useServerFn(askGroq);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [messages, loading]);

  const send = async () => {
    const trimmed = input.trim();
    if (!trimmed || loading) return;
    const next: Message[] = [...messages, { role: "user", text: trimmed }];
    setMessages(next);
    setInput("");
    setLoading(true);

    try {
      const chat: ChatMsg[] = next.map((m) => ({
        role: m.role,
        content: m.text,
      }));
      const res = await callGroq({ data: { messages: chat } });
      setMessages((m) => [...m, { role: "assistant", text: res.content || t("ai_error") }]);
    } catch (e) {
      console.error(e);
      setMessages((m) => [...m, { role: "assistant", text: t("ai_error") }]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex h-[70vh] flex-col">
      <div className="flex items-center justify-between border-b border-outline-variant p-4">
        <div className="flex items-center gap-2">
          <div className="flex h-9 w-9 items-center justify-center rounded-full bg-primary-fixed text-primary">
            <Icon name="smart_toy" />
          </div>
          <h2 className="font-headline-md text-headline-md text-on-surface">{t("ai_support")}</h2>
        </div>
        <button type="button" onClick={onClose} aria-label={t("close")} className="rounded-full p-2 hover:bg-surface-container">
          <Icon name="close" />
        </button>
      </div>

      <div ref={scrollRef} className="flex-1 space-y-3 overflow-y-auto bg-surface-alt p-4">
        {messages.map((m, i) => (
          <div key={i} className={cn("flex", m.role === "user" ? "justify-end" : "justify-start")}>
            <div
              className={cn(
                "max-w-[78%] whitespace-pre-wrap rounded-2xl px-4 py-2.5 text-sm shadow-sm",
                m.role === "user"
                  ? "rounded-br-sm bg-primary text-on-primary"
                  : "rounded-bl-sm bg-pure-white text-on-surface",
              )}
            >
              {m.text}
            </div>
          </div>
        ))}
        {loading && (
          <div className="flex justify-start">
            <div className="rounded-2xl rounded-bl-sm bg-pure-white px-4 py-2.5 text-sm text-on-surface-variant shadow-sm">
              {t("ai_thinking")}
            </div>
          </div>
        )}
      </div>

      <div className="flex gap-2 border-t border-outline-variant p-3">
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && send()}
          placeholder={t("ai_placeholder")}
          className="flex-1 rounded-full border border-outline-variant bg-surface-container-low px-4 py-2 text-sm focus:border-primary focus:outline-none"
          disabled={loading}
        />
        <button
          type="button"
          onClick={send}
          disabled={loading || !input.trim()}
          className="rounded-full bg-primary px-4 py-2 font-bold text-on-primary disabled:opacity-50"
        >
          <Icon name="send" />
        </button>
      </div>
    </div>
  );
}
