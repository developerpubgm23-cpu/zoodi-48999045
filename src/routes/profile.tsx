import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { PageShell } from "@/components/zoodi/PageShell";
import { Icon } from "@/components/zoodi/Icon";
import { formatSom } from "@/lib/format";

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

const STATUS_LABEL: Record<OrderStatus, string> = {
  pending: "Pending Payment",
  shipped: "In Transit",
  delivered: "Delivered",
};

const STATUS_CLASS: Record<OrderStatus, string> = {
  pending: "bg-secondary-container text-on-secondary-container",
  shipped: "bg-tertiary-container text-on-tertiary",
  delivered: "bg-primary-fixed text-primary",
};

const SETTINGS = [
  { icon: "payments", label: "Payout Methods" },
  { icon: "inventory_2", label: "My Listings" },
  { icon: "support_agent", label: "Support" },
  { icon: "logout", label: "Log Out" },
];

export const Route = createFileRoute("/profile")({
  head: () => ({ meta: [{ title: "Profil — ZOODI" }] }),
  component: ProfilePage,
});

function ProfilePage() {
  const [tab, setTab] = useState<OrderStatus>("pending");
  const tabs: { id: OrderStatus; label: string; count: number }[] = [
    { id: "pending", label: "Pending", count: 4 },
    { id: "shipped", label: "Shipped", count: 12 },
    { id: "delivered", label: "Delivered", count: 85 },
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
                Dropshipper ID: #77420
              </p>
              <div className="text-label-sm font-label-lg mt-2 inline-flex items-center rounded-full bg-primary-fixed px-3 py-1 text-primary">
                Premium Seller
              </div>
            </div>
            <button
              type="button"
              className="rounded-full p-2 transition-colors hover:bg-surface-container"
              aria-label="Sozlamalar"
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
              Total Earnings
            </span>
            <span className="font-headline-md text-headline-md mt-1 text-primary">
              {formatSom(24_500_000)}
            </span>
          </div>
          <div className="flex flex-col justify-between rounded-xl border border-outline-variant bg-pure-white p-4 shadow-sm">
            <span className="font-label-sm text-label-sm text-on-surface-variant">
              Monthly ROI
            </span>
            <span className="font-headline-md text-headline-md mt-1 text-tertiary">
              +12.4%
            </span>
          </div>
        </div>

        {/* Orders */}
        <section>
          <div className="mb-stack-sm flex items-center justify-between px-1">
            <h2 className="font-headline-md text-headline-md">My Orders</h2>
            <button className="font-label-lg text-label-lg text-primary hover:underline">
              View All
            </button>
          </div>
          <div className="no-scrollbar flex gap-2 overflow-x-auto pb-2">
            {tabs.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                className={`font-label-lg text-label-lg whitespace-nowrap rounded-full px-5 py-2.5 transition-transform active:scale-95 ${
                  tab === t.id
                    ? "bg-primary text-on-primary"
                    : "bg-surface-container-high text-on-surface"
                }`}
              >
                {t.label} ({t.count})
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
                      Order #{order.id}
                    </p>
                    <p className="font-label-sm text-label-sm text-on-surface-variant">
                      {order.date}
                    </p>
                  </div>
                  <span
                    className={`text-label-sm font-label-lg rounded-full px-3 py-1 ${STATUS_CLASS[order.status]}`}
                  >
                    {STATUS_LABEL[order.status]}
                  </span>
                </div>
                <div className="flex gap-4">
                  <div className="h-20 w-20 overflow-hidden rounded-lg border border-outline-variant bg-surface-container-low">
                    <img
                      src={order.product.image}
                      alt={order.product.title}
                      className="h-full w-full object-cover"
                    />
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
                        <>
                          <button className="font-label-lg text-label-lg rounded-lg border border-primary px-4 py-1.5 text-primary transition-colors hover:bg-primary-fixed">
                            Details
                          </button>
                          <button className="font-label-lg text-label-lg rounded-lg bg-primary px-4 py-1.5 text-on-primary shadow-sm transition-all hover:opacity-90 active:scale-95">
                            Pay Now
                          </button>
                        </>
                      )}
                      {order.status === "shipped" && (
                        <div className="flex w-full items-center justify-between">
                          <span className="font-label-sm text-label-sm flex items-center gap-1 text-on-surface-variant">
                            <Icon
                              name="local_shipping"
                              style={{ fontSize: 16 }}
                            />
                            {order.meta}
                          </span>
                          <button className="font-label-lg text-label-lg rounded-lg bg-surface-container-high px-4 py-1.5 text-on-surface transition-colors hover:bg-surface-container-highest">
                            Track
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
                Bu yerda hozircha buyurtma yo'q
              </div>
            )}
          </div>
        </section>

        {/* Settings */}
        <section className="space-y-stack-sm">
          <h2 className="font-headline-md text-headline-md px-1">Settings & Tools</h2>
          <div className="divide-y divide-surface-variant overflow-hidden rounded-xl border border-outline-variant bg-pure-white shadow-sm">
            {SETTINGS.map((s) => (
              <button
                key={s.label}
                type="button"
                className="group flex w-full items-center justify-between p-4 transition-colors hover:bg-surface-container-low"
              >
                <div className="flex items-center gap-3">
                  <div className="rounded-lg bg-primary-fixed p-2 text-primary transition-transform group-hover:scale-110">
                    <Icon name={s.icon} />
                  </div>
                  <span className="font-body-lg text-body-lg">{s.label}</span>
                </div>
                <Icon name="chevron_right" className="text-outline" />
              </button>
            ))}
          </div>
        </section>
      </div>
    </PageShell>
  );
}
