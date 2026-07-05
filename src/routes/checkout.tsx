import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { z } from "zod";
import { zodValidator, fallback } from "@tanstack/zod-adapter";
import { useServerFn } from "@tanstack/react-start";
import { PageShell } from "@/components/zoodi/PageShell";
import { Icon } from "@/components/zoodi/Icon";
import { formatSom } from "@/lib/format";
import { PRODUCTS, type Product } from "@/lib/products";
import { clearCart, useCart } from "@/lib/cart-store";
import { useT } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { useTelegramUser, useTelegramInitData, openExternal } from "@/lib/telegram";
import { createOrder, setOrderPayment, type PaymentMethod, type DeliveryMethod } from "@/lib/orders";
import { createInpayInvoice } from "@/lib/inpay.functions";
import btsLogo from "@/assets/BTS_POCHTA_LOGO.jpeg.asset.json";
import uzpostLogo from "@/assets/UZPOST_LOGO.jpeg.asset.json";
import clickLogo from "@/assets/Click_LOGO.jpeg.asset.json";
import paymeLogo from "@/assets/PayMe_LOGO.jpeg.asset.json";
import cashLogo from "@/assets/Cash_LOGO.jpeg.asset.json";
import { assetUrl } from "@/lib/asset-url";

const searchSchema = z.object({
  productId: fallback(z.string().optional(), undefined),
  size: fallback(z.string().optional(), undefined),
  color: fallback(z.string().optional(), undefined),
});

export const Route = createFileRoute("/checkout")({
  head: () => ({ meta: [{ title: "Checkout — ZOODI" }] }),
  validateSearch: zodValidator(searchSchema),
  component: CheckoutPage,
});

type DeliveryTime = "morning" | "afternoon" | "evening";

const PROMO_RULES: Record<string, { rate: number; minSubtotal?: number }> = {
  ZOODI5: { rate: 0.05 },
  ZOODI3: { rate: 0.03, minSubtotal: 100_000 },
};

function CheckoutPage() {
  const t = useT();
  const navigate = useNavigate();
  const { productId, size, color } = Route.useSearch();
  const cart = useCart();
  const tgUser = useTelegramUser();
  const initData = useTelegramInitData();
  const createOrderFn = useServerFn(createOrder);
  const setPaymentFn = useServerFn(setOrderPayment);
  const invokeInpay = useServerFn(createInpayInvoice);

  const items: { product: Product; quantity: number }[] = useMemo(() => {
    if (productId) {
      const p = PRODUCTS.find((x) => x.id === productId);
      return p ? [{ product: p, quantity: 1 }] : [];
    }
    return cart
      .map((c) => {
        const p = PRODUCTS.find((x) => x.id === c.productId);
        return p ? { product: p, quantity: c.quantity } : null;
      })
      .filter((x): x is { product: Product; quantity: number } => !!x);
  }, [productId, cart]);

  const subtotal = items.reduce((s, i) => s + i.product.price * i.quantity, 0);

  const defaultName = tgUser
    ? `${tgUser.first_name}${tgUser.last_name ? " " + tgUser.last_name : ""}`
    : "";

  const [name, setName] = useState(defaultName);
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");
  const [comment, setComment] = useState("");
  const [delivery, setDelivery] = useState<DeliveryMethod>("bts");
  const [time, setTime] = useState<DeliveryTime>("afternoon");
  const [payment, setPayment] = useState<PaymentMethod>("click");
  const [promo, setPromo] = useState("");
  const [promoRate, setPromoRate] = useState(0);
  const [promoError, setPromoError] = useState<string | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitted, setSubmitted] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!name && defaultName) setName(defaultName);
  }, [defaultName, name]);

  const discount = Math.round(subtotal * promoRate);
  const total = subtotal - discount;
  const promoApplied = promoRate > 0;

  const applyPromo = () => {
    const code = promo.trim().toUpperCase();
    const rule = PROMO_RULES[code];
    if (!rule) {
      setPromoRate(0);
      setPromoError(t("promo_invalid"));
      return;
    }
    if (rule.minSubtotal && subtotal < rule.minSubtotal) {
      setPromoRate(0);
      setPromoError(`Promokod ${formatSom(rule.minSubtotal)} dan yuqori buyurtma uchun`);
      return;
    }
    setPromoRate(rule.rate);
    setPromoError(null);
  };

  const submit = async () => {
    const next: Record<string, string> = {};
    if (!name.trim()) next.name = t("field_required");
    if (!phone.trim()) next.phone = t("field_required");
    else if (phone.replace(/\D/g, "").length < 9) next.phone = t("invalid_phone");
    if (!address.trim()) next.address = t("field_required");
    setErrors(next);
    if (Object.keys(next).length > 0) return;

    setBusy(true);
    try {
      if (!initData) {
        throw new Error("Buyurtma berish uchun Telegram orqali kirishingiz kerak.");
      }
      const order = await createOrderFn({
        data: {
          telegram_init_data: initData,
          telegram_id: tgUser?.id ?? null,
          telegram_username: tgUser?.username ?? null,
          telegram_first_name: tgUser?.first_name ?? null,
          telegram_last_name: tgUser?.last_name ?? null,
          customer_name: name.trim(),
          phone: phone.trim(),
          address: address.trim(),
          comment: comment.trim(),
          delivery_method: delivery,
          delivery_time: time,
          payment_method: payment,
          items: items.map(({ product, quantity }) => {
            const colorObj = color
              ? product.colors?.find((c) => c.name === color)
              : undefined;
            const displayTitle = [product.title, size, color].filter(Boolean).join(" • ");
            return {
              productId: product.id,
              title: displayTitle,
              image: colorObj?.image ?? product.images[0],
              price: product.price,
              quantity,
            };
          }),
          subtotal,
          discount,
          total,
          status: "pending",
          payment_url: null,
          inpay_order_id: null,
          promo_code: promoApplied ? promo.trim().toUpperCase() : undefined,
        },
      });
      const orderId = order.id;

      if (!productId) clearCart();

      if (payment === "click" || payment === "payme") {
        const origin =
          typeof window !== "undefined" ? window.location.origin : "";
        const invoice = await invokeInpay({
          data: {
            amount: order.total,
            orderId,
            paymentMethod: payment,
            description: `ZOODI #${orderId.slice(0, 6)}`,
            phone: phone.replace(/\D/g, ""),
            callbackUrl: origin
              ? `${origin}/api/public/inpay/webhook`
              : undefined,
          },
        });

        await setPaymentFn({
          data: {
            id: orderId,
            payment_url: invoice.url,
            inpay_order_id: invoice.inpayOrderId,
            initData,
          },
        });

        openExternal(invoice.url);
        setSubmitted(true);
        return;
      }

      setSubmitted(true);
    } catch (e) {
      console.error(e);
      setErrors({ form: e instanceof Error ? e.message : "Xatolik" });
    } finally {
      setBusy(false);
    }
  };

  if (submitted) {
    return (
      <PageShell topVariant="back" topTitle={t("checkout")}>
        <div className="px-margin-main flex flex-col items-center gap-4 py-16 text-center">
          <div className="flex h-20 w-20 items-center justify-center rounded-full bg-primary-fixed text-primary">
            <Icon name="check_circle" style={{ fontSize: 48 }} filled />
          </div>
          <h1 className="font-headline-lg-mobile text-headline-lg-mobile text-on-surface">
            {t("order_success")}
          </h1>
          <p className="font-body-md text-body-md text-on-surface-variant">
            {t("order_success_hint")}
          </p>
          <div className="flex gap-2">
            <Link
              to="/profile"
              className="mt-4 rounded-xl bg-primary px-6 py-3 font-bold text-on-primary"
            >
              {t("my_orders")}
            </Link>
            <Link
              to="/"
              className="mt-4 rounded-xl border border-outline-variant bg-pure-white px-6 py-3 font-bold text-on-surface"
            >
              {t("back_to_home")}
            </Link>
          </div>
        </div>
      </PageShell>
    );
  }

  if (items.length === 0) {
    return (
      <PageShell topVariant="back" topTitle={t("checkout")}>
        <div className="px-margin-main py-16 text-center">
          <p className="text-on-surface-variant">{t("empty_cart")}</p>
          <button
            type="button"
            onClick={() => navigate({ to: "/" })}
            className="mt-4 rounded-xl bg-primary px-6 py-3 text-on-primary"
          >
            {t("start_shopping")}
          </button>
        </div>
      </PageShell>
    );
  }

  return (
    <PageShell topVariant="back" topTitle={t("checkout")} bottomPad="nav-action">
      <div className="space-y-stack-lg px-margin-main py-stack-md">
        <section className="rounded-xl border border-outline-variant bg-pure-white p-4">
          <div className="space-y-3">
            {items.map(({ product, quantity }) => {
              const colorObj = color ? product.colors?.find((c) => c.name === color) : undefined;
              return (
                <div key={product.id} className="flex gap-3">
                  <div className="h-14 w-14 flex-shrink-0 overflow-hidden rounded-lg bg-surface-container-low">
                    <img src={colorObj?.image ?? product.images[0]} alt={product.title} className="h-full w-full object-cover" />
                  </div>
                  <div className="flex flex-1 items-center justify-between">
                    <div>
                      <p className="font-label-lg text-label-lg line-clamp-1 text-on-surface">{product.title}</p>
                      <p className="font-label-sm text-label-sm text-on-surface-variant">
                        x{quantity}{size ? ` • ${size}` : ""}{color ? ` • ${color}` : ""}
                      </p>
                    </div>
                    <p className="font-body-lg text-body-lg font-bold text-primary">
                      {formatSom(product.price * quantity)}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        <Section title={t("contact_info")}>
          <Field label={t("full_name")} error={errors.name}>
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              maxLength={80}
              className={fieldCls(!!errors.name)}
              placeholder="Alex Johnston"
            />
          </Field>
          <Field label={t("phone_number")} error={errors.phone}>
            <input
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              maxLength={20}
              inputMode="tel"
              className={fieldCls(!!errors.phone)}
              placeholder="+998 90 123 45 67"
            />
          </Field>
        </Section>

        <Section title={t("delivery_method_label")}>
          <div className="grid grid-cols-2 gap-2">
            <LogoPill
              active={delivery === "bts"}
              onClick={() => setDelivery("bts")}
              logo={assetUrl(btsLogo.url)}
              label="BTS"
            />
            <LogoPill
              active={delivery === "uzpost"}
              onClick={() => setDelivery("uzpost")}
              logo={assetUrl(uzpostLogo.url)}
              label="UZPOST"
            />
          </div>
          <Field label={t("delivery_address")} error={errors.address}>
            <input
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              maxLength={200}
              className={fieldCls(!!errors.address)}
              placeholder={t("address_hint")}
            />
          </Field>
          <div className="space-y-2">
            <p className="font-label-lg text-label-lg text-on-surface-variant">{t("delivery_time_label")}</p>
            <div className="grid grid-cols-3 gap-2">
              <OptionPill active={time === "morning"} onClick={() => setTime("morning")}>{t("time_morning")}</OptionPill>
              <OptionPill active={time === "afternoon"} onClick={() => setTime("afternoon")}>{t("time_afternoon")}</OptionPill>
              <OptionPill active={time === "evening"} onClick={() => setTime("evening")}>{t("time_evening")}</OptionPill>
            </div>
          </div>
        </Section>

        <Section title={t("payment_method")}>
          <div className="grid grid-cols-3 gap-2">
            <LogoPill active={payment === "click"} onClick={() => setPayment("click")} logo={assetUrl(clickLogo.url)} label={t("click_pay")} />
            <LogoPill active={payment === "payme"} onClick={() => setPayment("payme")} logo={assetUrl(paymeLogo.url)} label={t("payme_pay")} />
            <LogoPill active={payment === "cash"} onClick={() => setPayment("cash")} logo={assetUrl(cashLogo.url)} label={t("cash")} />
          </div>
        </Section>

        <Section title={t("promo_code")}>
          <div className="flex gap-2">
            <input
              value={promo}
              onChange={(e) => { setPromo(e.target.value); setPromoRate(0); setPromoError(null); }}
              maxLength={20}
              className={fieldCls(!!promoError)}
              placeholder={t("promo_placeholder")}
            />
            <button
              type="button"
              onClick={applyPromo}
              className="rounded-xl bg-primary px-4 font-bold text-on-primary active:scale-95"
            >
              {t("apply")}
            </button>
          </div>
          {promoApplied && <p className="text-label-sm font-label-lg text-primary">{t("promo_applied")}</p>}
          {promoError && <p className="text-label-sm font-label-lg text-error">{promoError}</p>}
        </Section>

        <Section title={t("comment_label")}>
          <textarea
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            maxLength={500}
            rows={3}
            className={cn(fieldCls(false), "resize-none")}
            placeholder={t("comment_placeholder")}
          />
        </Section>

        <section className="item-card-shadow space-y-3 rounded-xl bg-pure-white p-5">
          <h2 className="font-headline-md text-headline-md text-on-surface">{t("order_summary")}</h2>
          <div className="space-y-2 border-b border-surface-variant pb-3">
            <Row label={t("subtotal")} value={formatSom(subtotal)} />
            {discount > 0 && <Row label={t("discount")} value={`-${formatSom(discount)}`} valueClass="text-primary" />}
            <Row label={t("delivery")} value={t("free")} valueClass="text-primary" />
          </div>
          <div className="flex items-end justify-between">
            <span className="font-headline-md text-headline-md text-on-surface">{t("total")}</span>
            <span className="font-headline-lg-mobile text-headline-lg-mobile text-primary">{formatSom(total)}</span>
          </div>
        </section>

        {errors.form && (
          <p className="text-center text-sm text-error">{errors.form}</p>
        )}
      </div>

      <div className="glass fixed bottom-16 left-1/2 z-[55] w-full max-w-[480px] -translate-x-1/2 border-t border-surface-variant p-4">
        <button
          type="button"
          onClick={submit}
          disabled={busy}
          className="text-body-lg flex w-full items-center justify-center gap-3 rounded-xl bg-primary py-4 font-bold text-on-primary shadow-lg active:scale-95 disabled:opacity-50"
        >
          <span>{busy ? t("redirecting") : t("place_order")}</span>
          <Icon name="check" />
        </button>
      </div>
    </PageShell>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="space-y-3 rounded-xl border border-outline-variant bg-pure-white p-4">
      <h2 className="font-headline-md text-headline-md text-on-surface">{title}</h2>
      {children}
    </section>
  );
}

function Field({ label, error, children }: { label: string; error?: string; children: React.ReactNode }) {
  return (
    <label className="block space-y-1">
      <span className="font-label-lg text-label-lg text-on-surface-variant">{label}</span>
      {children}
      {error && <span className="text-label-sm font-label-lg block text-error">{error}</span>}
    </label>
  );
}

function fieldCls(invalid: boolean) {
  return cn(
    "font-body-md text-body-md w-full rounded-xl border bg-surface-container-low px-3 py-3 transition-colors focus:outline-none",
    invalid ? "border-error focus:border-error" : "border-outline-variant focus:border-primary",
  );
}

function OptionPill({
  active, onClick, icon, children,
}: {
  active: boolean; onClick: () => void; icon?: string; children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "flex items-center justify-center gap-1.5 rounded-xl border px-3 py-2.5 text-xs font-semibold transition-colors active:scale-95",
        active
          ? "border-primary bg-primary text-on-primary"
          : "border-outline-variant bg-surface-container-low text-on-surface",
      )}
    >
      {icon && <Icon name={icon} style={{ fontSize: 16 }} />}
      <span>{children}</span>
    </button>
  );
}

function Row({ label, value, valueClass }: { label: string; value: string; valueClass?: string }) {
  return (
    <div className="flex justify-between">
      <span className="font-body-md text-body-md text-on-surface-variant">{label}</span>
      <span className={cn("font-body-md text-body-md text-on-surface", valueClass)}>{value}</span>
    </div>
  );
}

function LogoPill({
  active, onClick, logo, label,
}: {
  active: boolean; onClick: () => void; logo: string; label: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "flex items-center justify-center gap-2 rounded-xl border px-3 py-2.5 text-xs font-semibold transition-colors active:scale-95",
        active
          ? "border-primary bg-primary/10 text-on-surface ring-2 ring-primary"
          : "border-outline-variant bg-surface-container-low text-on-surface",
      )}
    >
      <img src={logo} alt={label} className="h-5 w-5 rounded object-cover" />
      <span>{label}</span>
    </button>
  );
}
