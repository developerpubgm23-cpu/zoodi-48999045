import { createServerFn } from "@tanstack/react-start";
import { PRODUCTS, getProduct, type Product } from "./products";

// Backend layer: today serves a typed in-memory catalog. Swap the handler
// body to a DB query (Lovable Cloud) without changing any caller.

export const listProducts = createServerFn({ method: "GET" })
  .inputValidator((input: { category?: string; query?: string } | undefined) => input ?? {})
  .handler(async ({ data }): Promise<Product[]> => {
    let items = PRODUCTS;
    if (data.category && data.category !== "all") {
      items = items.filter((p) => p.category === data.category);
    }
    if (data.query) {
      const q = data.query.toLowerCase();
      items = items.filter((p) => p.title.toLowerCase().includes(q));
    }
    return items;
  });

export const getProductById = createServerFn({ method: "GET" })
  .inputValidator((input: { id: string }) => input)
  .handler(async ({ data }): Promise<Product | null> => {
    return getProduct(data.id) ?? null;
  });
