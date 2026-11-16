// @ts-check
import { defineConfig } from "astro/config";
import cloudflare from "@astrojs/cloudflare";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig({
  // Catalog pages prerender; the order-request endpoint opts into SSR per-route.
  output: "static",
  adapter: cloudflare({ imageService: "compile" }),
  // Nothing here uses sessions (the cart lives in localStorage), and leaving them on would make
  // the build demand a SESSION KV namespace that would otherwise never be read.
  session: false,
  site: "https://debbechwear.pages.dev",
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
