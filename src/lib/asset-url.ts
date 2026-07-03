// Lovable assets are served by the Lovable dev/preview middleware at
// /__l5e/assets-v1/... — that path only exists on the Lovable-hosted
// preview and the Lovable production deployment. When you export the
// project and deploy to Vercel/Netlify/etc. those relative URLs 404.
//
// Fix: prefix relative asset URLs with an absolute host. Configure it via
// the `VITE_ASSET_HOST` env var in Vercel (Project → Settings → Environment
// Variables), pointing to your Lovable-published domain, e.g.
//   VITE_ASSET_HOST=https://zoodi.lovable.app
//
// If not set, we fall back to the current window origin (works on Lovable)
// or to the constant below during SSR/build.

const FALLBACK_HOST = "https://zoodi.lovable.app";

function resolveHost(): string {
  const envHost = (import.meta as any).env?.VITE_ASSET_HOST as string | undefined;
  if (envHost) return envHost.replace(/\/$/, "");
  if (typeof window !== "undefined" && window.location?.origin) {
    // On Lovable-hosted preview the middleware is present; on Vercel it's not.
    // If we're on vercel.app and no env is set, fall back to the Lovable host.
    if (window.location.origin.includes(".vercel.app")) return FALLBACK_HOST;
    return window.location.origin;
  }
  return FALLBACK_HOST;
}

export function assetUrl(u: string | undefined | null): string {
  if (!u) return "";
  if (u.startsWith("http://") || u.startsWith("https://") || u.startsWith("data:")) {
    return u;
  }
  if (u.startsWith("/__l5e/")) return resolveHost() + u;
  return u;
}
