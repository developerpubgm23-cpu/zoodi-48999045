DROP POLICY IF EXISTS "Anyone can create valid orders" ON public.orders;
DROP POLICY IF EXISTS "Telegram users can view own orders" ON public.orders;
DROP POLICY IF EXISTS "Order events are readable" ON public.order_status_events;

REVOKE ALL ON public.orders FROM anon;
REVOKE ALL ON public.orders FROM authenticated;
REVOKE ALL ON public.order_status_events FROM anon;
REVOKE ALL ON public.order_status_events FROM authenticated;

GRANT ALL ON public.orders TO service_role;
GRANT ALL ON public.order_status_events TO service_role;