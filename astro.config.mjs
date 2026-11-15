// @ts-check
import { defineConfig } from "astro/config";
import netlify from "@astrojs/netlify";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig({
  // Catalog pages prerender; the order-request endpoint opts into SSR per-route.
  output: "static",
  adapter: netlify({ imageCDN: false }),
  site: "https://debbech-wear.netlify.app",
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
