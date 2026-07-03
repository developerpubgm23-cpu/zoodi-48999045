// Lovable assets are served from Lovable's CDN via /__l5e/... paths.
// When hosted outside Lovable (e.g. Vercel), those relative paths 404.
// Prefix with the published Lovable domain so images work everywhere.

const LOVABLE_HOST = "https://zoodi.lovable.app";

export function assetUrl(u: string | undefined | null): string {
  if (!u) return "";
  if (u.startsWith("http://") || u.startsWith("https://") || u.startsWith("data:")) {
    return u;
  }
  if (u.startsWith("/__l5e/")) return LOVABLE_HOST + u;
  return u;
}
