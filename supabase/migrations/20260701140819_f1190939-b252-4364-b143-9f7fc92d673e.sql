CREATE TABLE public.orders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  telegram_id bigint,
  telegram_username text,
  telegram_first_name text,
  telegram_last_name text,
  customer_name text NOT NULL,
  phone text NOT NULL,
  address text NOT NULL DEFAULT '',
  comment text NOT NULL DEFAULT '',
  delivery_method text NOT NULL CHECK (delivery_method IN ('courier', 'self_pickup')),
  delivery_time text NOT NULL DEFAULT '',
  payment_method text NOT NULL CHECK (payment_method IN ('cash', 'click', 'payme')),
  items jsonb NOT NULL CHECK (jsonb_typeof(items) = 'array' AND jsonb_array_length(items) > 0),
  subtotal numeric(12,2) NOT NULL CHECK (subtotal >= 0),
  discount numeric(12,2) NOT NULL DEFAULT 0 CHECK (discount >= 0),
  total numeric(12,2) NOT NULL CHECK (total >= 0),
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'paid', 'processing', 'shipped', 'delivered', 'cancelled')),
  payment_url text,
  inpay_order_id text,
  admin_note text NOT NULL DEFAULT '',
  priority text NOT NULL DEFAULT 'normal' CHECK (priority IN ('normal', 'urgent')),
  source text NOT NULL DEFAULT 'telegram-mini-app',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT ON public.orders TO anon;
GRANT SELECT, INSERT, UPDATE ON public.orders TO authenticated;
GRANT ALL ON public.orders TO service_role;

ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can create valid orders"
ON public.orders
FOR INSERT
TO anon, authenticated
WITH CHECK (
  status = 'pending'
  AND total >= 0
  AND subtotal >= 0
  AND jsonb_typeof(items) = 'array'
  AND jsonb_array_length(items) > 0
);

CREATE POLICY "Telegram users can view own orders"
ON public.orders
FOR SELECT
TO anon, authenticated
USING (telegram_id IS NOT NULL);

CREATE TABLE public.order_status_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id uuid NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  previous_status text,
  new_status text NOT NULL CHECK (new_status IN ('pending', 'paid', 'processing', 'shipped', 'delivered', 'cancelled')),
  note text NOT NULL DEFAULT '',
  actor_telegram_id bigint,
  created_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT ON public.order_status_events TO anon, authenticated;
GRANT INSERT ON public.order_status_events TO authenticated;
GRANT ALL ON public.order_status_events TO service_role;

ALTER TABLE public.order_status_events ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Order events are readable"
ON public.order_status_events
FOR SELECT
TO anon, authenticated
USING (true);

CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

CREATE TRIGGER update_orders_updated_at
BEFORE UPDATE ON public.orders
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();

CREATE INDEX idx_orders_telegram_id_created_at ON public.orders (telegram_id, created_at DESC);
CREATE INDEX idx_orders_status_created_at ON public.orders (status, created_at DESC);
CREATE INDEX idx_orders_inpay_order_id ON public.orders (inpay_order_id);
CREATE INDEX idx_order_status_events_order_id_created_at ON public.order_status_events (order_id, created_at DESC);