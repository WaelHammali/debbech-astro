// @ts-check
import { defineConfig } from "astro/config";
import cloudflare from "@astrojs/cloudflare";
import netlify from "@astrojs/netlify";
import tailwindcss from "@tailwindcss/vite";

// Both adapters stay wired up only while the site is being moved from Netlify to Cloudflare, so a
// single commit deploys correctly on either. Netlify sets NETLIFY=true in its own build image, so
// nothing has to be configured there; Cloudflare is the default everywhere else.
// Once Netlify is retired: drop this branch, the @astrojs/netlify dependency and the SITE_URL
// override below, and go back to calling cloudflare() directly.
const onNetlify = process.env.NETLIFY === "true";

export default defineConfig({
  // Catalog pages prerender; the order-request endpoint opts into SSR per-route.
  output: "static",
  adapter: onNetlify ? netlify({ imageCDN: false }) : cloudflare({ imageService: "compile" }),
  // Nothing here uses sessions (the cart lives in localStorage), and leaving them on would make
  // the build demand a SESSION KV namespace (Cloudflare) or Blobs (Netlify) that is never read.
  session: false,
  site: process.env.SITE_URL ?? (onNetlify ? "https://debechxwear.netlify.app" : "https://debbechwear.pages.dev"),
  i18n: {
    locales: ["en", "ar"],
    defaultLocale: "en",
    routing: { prefixDefaultLocale: true },
  },
  image: {
    remotePatterns: [{ protocol: "https", hostname: "*.supabase.co" }],
  },
  prefetch: { prefetchAll: true, defaultStrategy: "viewport" },
  vite: { plugins: [tailwindcss()] },
});
