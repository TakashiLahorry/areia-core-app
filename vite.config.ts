import { defineConfig } from "vite";
import react from "@vitejs/plugin-react-swc";
import path from "path";
import { VitePWA } from "vite-plugin-pwa";

function escapeAttr(s) {
  return String(s ?? "")
    .replace(/&/g, "&amp;")
    .replace(/"/g, "&quot;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

/** Em `vite dev`, substitui placeholders do index.html para não exibir __PAGE_TITLE__ literal no browser. */
function catalogHtmlDevDefaults() {
  const origin = process.env.VITE_DEV_ORIGIN || "http://localhost:8081";
  const ogImg = `${origin}/og-image.png`;
  const map = {
    __PAGE_TITLE__: "Areiia.",
    __META_DESCRIPTION__:
      "Crie e gerencie catálogos digitais independentes. Plataforma SaaS multi-tenant com painel completo, PDV e checkout.",
    __OG_TITLE__: "Areiia.",
    __OG_DESCRIPTION__: "Cada estabelecimento, seu próprio catálogo. Multi-tenant, escalável, pronto para vender.",
    __TWITTER_TITLE__: "Areiia.",
    __TWITTER_DESCRIPTION__: "Cada estabelecimento, seu próprio catálogo.",
    __OG_IMAGE__: ogImg,
    __TWITTER_IMAGE__: ogImg,
    __CANONICAL_URL__: `${origin}/`,
  };
  return {
    name: "catalog-html-dev-defaults",
    transformIndexHtml(html, ctx) {
      if (!ctx.server) return html;
      let out = html;
      for (const [key, val] of Object.entries(map)) {
        out = out.split(key).join(escapeAttr(val));
      }
      return out;
    },
  };
}

export default defineConfig(({ mode }) => ({
  server: {
    host: "::",
    port: 8081,
    hmr: {
      overlay: false,
    },
  },
  plugins: [
    react(),
    catalogHtmlDevDefaults(),
    VitePWA({
      registerType: "autoUpdate",
      includeAssets: ["placeholder.svg", "robots.txt"],
      manifest: {
        name: "Areia Catálogo",
        short_name: "Areia",
        description:
          "Crie e gerencie catálogos digitais. Multi-tenant com painel, PDV e checkout.",
        theme_color: "#ffffff",
        background_color: "#ffffff",
        display: "standalone",
        scope: "/",
        start_url: "/",
        lang: "pt-BR",
        icons: [
          {
            src: "/android-chrome-192x192.png",
            sizes: "192x192",
            type: "image/png",
          },
          {
            src: "/android-chrome-512x512.png",
            sizes: "512x512",
            type: "image/png",
          },
        ]
      },
      workbox: {
        globPatterns: ["**/*.{js,css,html,ico,png,svg,woff2}"],
      },
    }),
  ].filter(Boolean),
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
    dedupe: ["react", "react-dom", "react/jsx-runtime", "react/jsx-dev-runtime", "@tanstack/react-query", "@tanstack/query-core"],
  },
}));
