/**
 * Serve Vite `dist/` e injeta meta OG/Twitter no `index.html` para crawlers em `/loja/:slug/produto/:id`.
 * Env: PORT, STOREFRONT_PUBLIC_URL, CATALOG_API_URL, OG_ALWAYS_FETCH (opcional: "1" força fetch para qualquer UA).
 */
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DIST = path.resolve(__dirname, "..", "dist");
const INDEX_PATH = path.join(DIST, "index.html");

const PORT = Number(process.env.PORT || 8080);
const PUBLIC_ORIGIN = (process.env.STOREFRONT_PUBLIC_URL || "").replace(/\/$/, "");
const API_BASE = (process.env.CATALOG_API_URL || "").replace(/\/$/, "");
const OG_ALWAYS = process.env.OG_ALWAYS_FETCH === "1";

const DEFAULT_DESC =
  "Crie e gerencie catálogos digitais independentes. Plataforma SaaS multi-tenant com painel completo, PDV e checkout.";
const DEFAULT_OG_DESC = "Cada estabelecimento, seu próprio catálogo. Multi-tenant, escalável, pronto para vender.";

function escapeAttr(s) {
  return String(s ?? "")
    .replace(/&/g, "&amp;")
    .replace(/"/g, "&quot;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

function defaultPlaceholderMap(requestPath) {
  const canonical = PUBLIC_ORIGIN ? `${PUBLIC_ORIGIN}${requestPath === "/" ? "/" : requestPath}` : "/";
  const ogImg = PUBLIC_ORIGIN ? `${PUBLIC_ORIGIN}/og-image.png` : "/og-image.png";
  return {
    __PAGE_TITLE__: "Areiia.",
    __META_DESCRIPTION__: DEFAULT_DESC,
    __OG_TITLE__: "Areiia.",
    __OG_DESCRIPTION__: DEFAULT_OG_DESC,
    __TWITTER_TITLE__: "Areiia.",
    __TWITTER_DESCRIPTION__: "Cada estabelecimento, seu próprio catálogo.",
    __OG_IMAGE__: ogImg,
    __TWITTER_IMAGE__: ogImg,
    __CANONICAL_URL__: canonical,
  };
}

function mapApiMetaToPlaceholders(data, requestPath) {
  const canonical = data.canonicalUrl || (PUBLIC_ORIGIN ? `${PUBLIC_ORIGIN}${requestPath}` : requestPath);
  const img = data.imageUrl || (PUBLIC_ORIGIN ? `${PUBLIC_ORIGIN}/og-image.png` : "/og-image.png");
  const title = data.title || "Areiia.";
  const desc = data.description || DEFAULT_DESC;
  return {
    __PAGE_TITLE__: title,
    __META_DESCRIPTION__: desc,
    __OG_TITLE__: title,
    __OG_DESCRIPTION__: desc,
    __TWITTER_TITLE__: title,
    __TWITTER_DESCRIPTION__: desc,
    __OG_IMAGE__: img,
    __TWITTER_IMAGE__: img,
    __CANONICAL_URL__: canonical,
  };
}

function applyPlaceholders(html, map) {
  let out = html;
  for (const [key, val] of Object.entries(map)) {
    out = out.split(key).join(escapeAttr(val));
  }
  return out;
}

function isCrawler(ua) {
  if (!ua) return false;
  return /facebookexternalhit|WhatsApp|Facebot|Twitterbot|LinkedInBot|Slackbot|TelegramBot|Pinterest|vkShare|Discordbot|Googlebot/i.test(
    ua,
  );
}

function parseProductPath(pathname) {
  const m = pathname.match(/^\/loja\/([^/]+)\/produto\/([^/?#]+)\/?$/);
  if (!m) return null;
  return { slug: decodeURIComponent(m[1]), id: decodeURIComponent(m[2]) };
}

async function fetchOgMeta(slug, id) {
  if (!API_BASE) return null;
  const url = `${API_BASE}/storefront/og-meta?storeSlug=${encodeURIComponent(slug)}&productId=${encodeURIComponent(id)}`;
  try {
    const res = await fetch(url, { headers: { Accept: "application/json" } });
    if (!res.ok) return null;
    const body = await res.json();
    return body?.data ?? null;
  } catch {
    return null;
  }
}

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".ico": "image/x-icon",
  ".png": "image/png",
  ".svg": "image/svg+xml",
  ".webp": "image/webp",
  ".woff2": "font/woff2",
  ".webmanifest": "application/manifest+json",
  ".txt": "text/plain; charset=utf-8",
};

let indexTemplate = "";

function loadIndexTemplate() {
  indexTemplate = fs.readFileSync(INDEX_PATH, "utf8");
}

function safeJoinPublic(relPath) {
  const normalized = path.posix.normalize(relPath).replace(/^(\.\.(\/|$))+/, "");
  const abs = path.join(DIST, normalized);
  if (!abs.startsWith(DIST)) return null;
  return abs;
}

const server = http.createServer(async (req, res) => {
  try {
    const host = req.headers.host || "localhost";
    const url = new URL(req.url || "/", `http://${host}`);
    let pathname = decodeURIComponent(url.pathname);
    if (pathname.length > 1 && pathname.endsWith("/")) pathname = pathname.slice(0, -1);

    const fileRel = pathname === "/" ? "index.html" : pathname.slice(1);
    const absFile = safeJoinPublic(fileRel);

    if (
      pathname !== "/" &&
      absFile &&
      absFile !== INDEX_PATH &&
      fs.existsSync(absFile) &&
      fs.statSync(absFile).isFile()
    ) {
      const ext = path.extname(absFile).toLowerCase();
      const type = MIME[ext] || "application/octet-stream";
      res.writeHead(200, { "Content-Type": type, "Cache-Control": ext === ".html" ? "no-cache" : "public, max-age=31536000" });
      fs.createReadStream(absFile).pipe(res);
      return;
    }

    const ua = req.headers["user-agent"] || "";
    const parsed = parseProductPath(pathname);
    let apiMeta = null;
    if (parsed && (OG_ALWAYS || isCrawler(ua))) {
      apiMeta = await fetchOgMeta(parsed.slug, parsed.id);
    }

    const map = apiMeta ? mapApiMetaToPlaceholders(apiMeta, pathname) : defaultPlaceholderMap(pathname);
    const html = applyPlaceholders(indexTemplate, map);
    res.writeHead(200, { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-cache" });
    res.end(html);
  } catch (e) {
    res.writeHead(500, { "Content-Type": "text/plain; charset=utf-8" });
    res.end(String(e?.message || e));
  }
});

try {
  loadIndexTemplate();
} catch (e) {
  console.error("Falha ao ler dist/index.html. Rode `npm run build` antes de `node server/catalog-server.mjs`.", e);
  process.exit(1);
}

server.listen(PORT, () => {
  console.log(`Catalog server http://0.0.0.0:${PORT} dist=${DIST}`);
  if (!API_BASE) console.warn("CATALOG_API_URL não definido: meta dinâmica de produto desativada.");
  if (!PUBLIC_ORIGIN) console.warn("STOREFRONT_PUBLIC_URL não definido: og:image/canonical podem ficar relativos.");
});
