CREATE POLICY "Client access blocked for orders"
ON public.orders
FOR ALL
TO anon, authenticated
USING (false)
WITH CHECK (false);

CREATE POLICY "Client access blocked for order events"
ON public.order_status_events
FOR ALL
TO anon, authenticated
USING (false)
WITH CHECK (false);