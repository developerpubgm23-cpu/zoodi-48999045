import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { PageShell } from "@/components/zoodi/PageShell";
import { Icon } from "@/components/zoodi/Icon";
import { formatSom } from "@/lib/format";
import { useT, type TKey, setLang, useLang, type Lang } from "@/lib/i18n";
import { cn } from "@/lib/utils";

type OrderStatus = "pending" | "shipped" | "delivered";

interface Order {
  id: string;
  date: string;
  status: OrderStatus;
  product: { title: string; image: string };
  price: number;
  meta?: string;
}

const ORDERS: Order[] = [
  {
    id: "DZ-9901",
    date: "Bugun, 14:20",
    status: "pending",
    product: {
      title: "iPhone 15 Pro 256GB Titanium",
      image:
        "https://lh3.googleusercontent.com/aida-public/AB6AXuDbSsmjpW0fce-WeKCTQ_C3nrYQ9SiA29GxhxkueRvYv4f_O8otT_hc7vZE3pfenHEk9DkYP39WZZIULu2i0Hf0TUN-3r_l74vPmR2n3e6Su7jXZLD25fYEj3NVGVG0Ut7dPHOoN1G2CLx-LRqHS4eSXYZZmQ48bA8MPAxIB6ilTA_DLx0bYQacgIRM7dfEm6PZJ9W5UPpNmAeFpCPScc_G51apWxJG15U5B6iN7ZE-ZqIBffoJZOCoY8DgFLlXjHDi1H3WG1XSNsQZ",
    },
    price: 12_400_000,
  },
  {
    id: "DZ-9844",
    date: "Oct 24, 2023",
    status: "shipped",
    product: {
      title: "Premium Wireless Headphones V2",
      image:
        "https://lh3.googleusercontent.com/aida-public/AB6AXuDXxAiJoSUDqcr1oUbtmS22Zo3Gy9g9Z-6XFv4YcrK4dQmF4EGOR2G0cH0HlI9G-b2gpDTbLqyboCXO_jTzcwxTlyUJAIZKuirY5VgAt3Js9vVQnMIml85UrHlwC-Xep1V1cHdtTr-Phc4qX_Dd11pEb0UX9YVTN4HQTAwkOGDRSXqBatWScemhu_2zTg5X3z1hVG-OiEctzYMnNcIOe3sN6MRld90vhgvy-SZFDoTKwibrDIwFA5tyZdUEJvdr9F2cupSbFgHqLPf9",
    },
    price: 1_250_000,
    meta: "2 days remaining",
  },
];

const STATUS_LABEL_KEYS: Record<OrderStatus, TKey> = {
  pending: "pending_payment",
  shipped: "in_transit",
  delivered: "delivered_label",
};

const STATUS_CLASS: Record<OrderStatus, string> = {
  pending: "bg-secondary-container text-on-secondary-container",
  shipped: "bg-tertiary-container text-on-tertiary",
  delivered: "bg-primary-fixed text-primary",
};

export const Route = createFileRoute("/profile")({
  head: () => ({ meta: [{ title: "Profil — ZOODI" }] }),
  component: ProfilePage,
});

type SheetKind = null | "ai" | "settings";

function ProfilePage() {
  const t = useT();
  const [tab, setTab] = useState<OrderStatus>("pending");
  const [sheet, setSheet] = useState<SheetKind>(null);
  const tabs: { id: OrderStatus; labelKey: TKey; count: number }[] = [
    { id: "pending", labelKey: "pending", count: 4 },
    { id: "shipped", labelKey: "shipped", count: 12 },
    { id: "delivered", labelKey: "delivered", count: 85 },
  ];

  const settings: { id: SheetKind | "noop"; icon: string; labelKey: TKey }[] = [
    { id: "noop", icon: "payments", labelKey: "payout_methods" },
    { id: "noop", icon: "inventory_2", labelKey: "my_listings" },
    { id: "ai", icon: "smart_toy", labelKey: "ai_support" },
    { id: "settings", icon: "settings", labelKey: "settings" },
    { id: "noop", icon: "logout", labelKey: "log_out" },
  ];

  return (
    <PageShell>
      <div className="space-y-stack-lg px-margin-main pt-stack-md">
        {/* User card */}
        <section className="relative overflow-hidden rounded-xl border border-outline-variant bg-pure-white p-stack-md shadow-lg">
          <div className="gap-stack-md relative z-10 flex items-center">
            <div className="h-20 w-20 overflow-hidden rounded-full border-4 border-primary-fixed bg-surface-container">
              <div
                className="flex h-full w-full items-center justify-center bg-primary-container text-2xl font-bold text-on-primary-container"
                aria-label="Avatar"
              >
                A
              </div>
            </div>
            <div className="flex-1">
              <h1 className="font-headline-md text-headline-md text-on-surface">
                Alex Johnston
              </h1>
              <p className="font-label-sm text-label-sm text-on-surface-variant">
                {t("dropshipper_id")}: #77420
              </p>
              <div className="text-label-sm font-label-lg mt-2 inline-flex items-center rounded-full bg-primary-fixed px-3 py-1 text-primary">
                {t("premium_seller")}
              </div>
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

        {/* Stats */}
        <div className="gap-stack-sm grid grid-cols-2">
          <div className="flex flex-col justify-between rounded-xl border border-outline-variant bg-pure-white p-4 shadow-sm">
            <span className="font-label-sm text-label-sm text-on-surface-variant">
              {t("total_earnings")}
            </span>
            <span className="font-headline-md text-headline-md mt-1 text-primary">
              {formatSom(24_500_000)}
            </span>
          </div>
          <div className="flex flex-col justify-between rounded-xl border border-outline-variant bg-pure-white p-4 shadow-sm">
            <span className="font-label-sm text-label-sm text-on-surface-variant">
              {t("monthly_roi")}
            </span>
            <span className="font-headline-md text-headline-md mt-1 text-tertiary">
              +12.4%
            </span>
          </div>
        </div>

        {/* Quick actions */}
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

        {/* Orders */}
        <section>
          <div className="mb-stack-sm flex items-center justify-between px-1">
            <h2 className="font-headline-md text-headline-md">{t("my_orders")}</h2>
            <button className="font-label-lg text-label-lg text-primary hover:underline">
              {t("view_all")}
            </button>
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
            {ORDERS.filter((o) => o.status === tab).map((order) => (
              <div
                key={order.id}
                className="rounded-xl border border-outline-variant bg-pure-white p-4 shadow-sm"
              >
                <div className="mb-3 flex items-start justify-between border-b border-surface-variant pb-3">
                  <div>
                    <p className="font-label-lg text-label-lg text-on-surface">
                      {t("order")} #{order.id}
                    </p>
                    <p className="font-label-sm text-label-sm text-on-surface-variant">
                      {order.date}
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
                <div className="flex gap-4">
                  <div className="h-20 w-20 overflow-hidden rounded-lg border border-outline-variant bg-surface-container-low">
                    <img src={order.product.image} alt={order.product.title} className="h-full w-full object-cover" />
                  </div>
                  <div className="flex flex-1 flex-col justify-between">
                    <div>
                      <p className="font-body-lg text-body-lg line-clamp-1 text-on-surface">
                        {order.product.title}
                      </p>
                      <p className="font-headline-md text-headline-md mt-1 text-primary">
                        {formatSom(order.price)}
                      </p>
                    </div>
                    <div className="flex justify-end gap-2">
                      {order.status === "pending" && (
                        <button className="font-label-lg text-label-lg rounded-lg bg-primary px-4 py-1.5 text-on-primary shadow-sm transition-all hover:opacity-90 active:scale-95">
                          {t("pay_now")}
                        </button>
                      )}
                      {order.status === "shipped" && (
                        <div className="flex w-full items-center justify-between">
                          <span className="font-label-sm text-label-sm flex items-center gap-1 text-on-surface-variant">
                            <Icon name="local_shipping" style={{ fontSize: 16 }} />
                            {order.meta}
                          </span>
                          <button className="font-label-lg text-label-lg rounded-lg bg-surface-container-high px-4 py-1.5 text-on-surface transition-colors hover:bg-surface-container-highest">
                            {t("track")}
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            ))}
            {ORDERS.filter((o) => o.status === tab).length === 0 && (
              <div className="rounded-xl border border-outline-variant bg-pure-white p-8 text-center text-on-surface-variant">
                {t("no_orders")}
              </div>
            )}
          </div>
        </section>

        {/* Settings list */}
        <section className="space-y-stack-sm">
          <h2 className="font-headline-md text-headline-md px-1">{t("settings_tools")}</h2>
          <div className="divide-y divide-surface-variant overflow-hidden rounded-xl border border-outline-variant bg-pure-white shadow-sm">
            {settings.map((s) => (
              <button
                key={s.labelKey}
                type="button"
                onClick={() => s.id === "ai" || s.id === "settings" ? setSheet(s.id) : undefined}
                className="group flex w-full items-center justify-between p-4 transition-colors hover:bg-surface-container-low"
              >
                <div className="flex items-center gap-3">
                  <div className="rounded-lg bg-primary-fixed p-2 text-primary transition-transform group-hover:scale-110">
                    <Icon name={s.icon} />
                  </div>
                  <span className="font-body-lg text-body-lg">{t(s.labelKey)}</span>
                </div>
                <Icon name="chevron_right" className="text-outline" />
              </button>
            ))}
          </div>
        </section>
      </div>

      {sheet && <BottomSheet onClose={() => setSheet(null)}>
        {sheet === "ai" ? <AISupportPanel onClose={() => setSheet(null)} /> : <SettingsPanel onClose={() => setSheet(null)} />}
      </BottomSheet>}
    </PageShell>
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
  const [dark, setDark] = useState(false);
  const [notif, setNotif] = useState(true);

  const langs: { code: Lang; label: string }[] = [
    { code: "uz", label: "O'zbek" },
    { code: "ru", label: "Русский" },
    { code: "en", label: "English" },
  ];

  return (
    <div className="space-y-stack-md p-5 pb-8">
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

      <ToggleRow icon="dark_mode" label={t("dark_mode")} value={dark} onChange={setDark} />
      <ToggleRow icon="notifications" label={t("notifications")} value={notif} onChange={setNotif} />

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

interface Message { role: "user" | "ai"; text: string }

function AISupportPanel({ onClose }: { onClose: () => void }) {
  const t = useT();
  const [messages, setMessages] = useState<Message[]>([{ role: "ai", text: t("ai_greeting") }]);
  const [input, setInput] = useState("");

  const send = () => {
    const trimmed = input.trim();
    if (!trimmed) return;
    setMessages((m) => [...m, { role: "user", text: trimmed }, { role: "ai", text: t("ai_canned") }]);
    setInput("");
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

      <div className="flex-1 space-y-3 overflow-y-auto bg-surface-alt p-4">
        {messages.map((m, i) => (
          <div key={i} className={cn("flex", m.role === "user" ? "justify-end" : "justify-start")}>
            <div
              className={cn(
                "max-w-[78%] rounded-2xl px-4 py-2.5 text-sm shadow-sm",
                m.role === "user"
                  ? "rounded-br-sm bg-primary text-on-primary"
                  : "rounded-bl-sm bg-pure-white text-on-surface",
              )}
            >
              {m.text}
            </div>
          </div>
        ))}
      </div>

      <div className="flex items-center gap-2 border-t border-outline-variant p-3">
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") send();
          }}
          maxLength={500}
          placeholder={t("ai_placeholder")}
          className="font-body-md text-body-md h-11 flex-1 rounded-full border border-outline-variant bg-surface-container-low px-4 focus:border-primary focus:outline-none"
        />
        <button
          type="button"
          onClick={send}
          aria-label={t("send")}
          className="flex h-11 w-11 items-center justify-center rounded-full bg-primary text-on-primary shadow-md active:scale-95"
        >
          <Icon name="send" />
        </button>
      </div>
    </div>
  );
}
