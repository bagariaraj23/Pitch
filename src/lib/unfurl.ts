import { lookup } from "node:dns/promises";
import { isIP } from "node:net";
import { ValidationError } from "@/lib/errors";
import { safeHttpUrl } from "@/lib/security";

export type UnfurledProduct = {
  url: string;
  title: string;
  imageUrl: string;
  amountRupees: number | null;
  currency: string | null;
  merchant: string;
  partial: boolean;
  detail: string;
};

const BLOCKED_HOST = /^(localhost|.*\.local|.*\.internal|metadata\.google\.internal)$/i;

export function isPrivateAddress(ip: string) {
  const mapped = ip.toLowerCase().startsWith("::ffff:") ? ip.slice(7) : ip;
  if (mapped.includes(":")) {
    const value = mapped.toLowerCase();
    if (value === "::1" || value === "::") return true;
    if (value.startsWith("fc") || value.startsWith("fd") || value.startsWith("fe80")) return true;
    return false;
  }
  const parts = mapped.split(".").map((part) => Number(part));
  if (parts.length !== 4 || parts.some((part) => !Number.isInteger(part) || part < 0 || part > 255)) return true;
  const [a, b] = parts;
  if (a === 0 || a === 10 || a === 127) return true;
  if (a === 169 && b === 254) return true;
  if (a === 172 && b >= 16 && b <= 31) return true;
  if (a === 192 && b === 168) return true;
  if (a === 100 && b >= 64 && b <= 127) return true;
  if (a >= 224) return true;
  return false;
}

export async function assertPublicUrl(raw: string) {
  const safe = safeHttpUrl(raw);
  if (!safe) throw new ValidationError("Links have to start with http:// or https://.");
  const url = new URL(safe);
  const host = url.hostname.replace(/^\[|\]$/g, "");
  if (BLOCKED_HOST.test(host)) throw new ValidationError("That link cannot be read.");
  const addresses = isIP(host) ? [host] : (await lookup(host, { all: true, verbatim: true })).map((row) => row.address);
  if (addresses.length === 0 || addresses.some(isPrivateAddress)) {
    throw new ValidationError("That link cannot be read.");
  }
  return safe;
}

function decode(value: string) {
  return value
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&#(\d+);/g, (_, code: string) => String.fromCodePoint(Number(code)))
    .trim();
}

function meta(html: string, key: string) {
  const escaped = key.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const patterns = [
    new RegExp(`<meta[^>]+(?:property|name)=["']${escaped}["'][^>]*content=["']([^"']+)["']`, "i"),
    new RegExp(`<meta[^>]+content=["']([^"']+)["'][^>]*(?:property|name)=["']${escaped}["']`, "i"),
  ];
  for (const pattern of patterns) {
    const match = html.match(pattern);
    if (match?.[1]) return decode(match[1]);
  }
  return "";
}

function asRecord(value: unknown): Record<string, unknown> | null {
  return value && typeof value === "object" ? (value as Record<string, unknown>) : null;
}

function productNode(value: unknown): Record<string, unknown> | null {
  const record = asRecord(value);
  if (!record) return null;
  const type = record["@type"];
  const types = (Array.isArray(type) ? type : [type]).map((item) => String(item).toLowerCase());
  if (types.includes("product")) return record;
  const graph = record["@graph"];
  if (Array.isArray(graph)) {
    for (const child of graph) {
      const found = productNode(child);
      if (found) return found;
    }
  }
  return null;
}

function textOf(value: unknown): string {
  if (typeof value === "string") return value.trim();
  if (Array.isArray(value)) return textOf(value[0]);
  const record = asRecord(value);
  if (!record) return "";
  if (typeof record.url === "string") return record.url.trim();
  if (typeof record.name === "string") return record.name.trim();
  return "";
}

function offerOf(product: Record<string, unknown>) {
  const offers = product.offers;
  const offer = Array.isArray(offers) ? asRecord(offers[0]) : asRecord(offers);
  if (!offer) return { amount: "", currency: "" };
  const price = offer.price ?? offer.lowPrice;
  return {
    amount: typeof price === "number" ? String(price) : typeof price === "string" ? price : "",
    currency: typeof offer.priceCurrency === "string" ? offer.priceCurrency : "",
  };
}

export function rupeesFromPrice(raw: string, currency: string | null) {
  const normalized = raw.replace(/[₹,\s]/g, "").replace(/^rs\.?/i, "");
  const amount = Number(normalized);
  if (!Number.isFinite(amount) || amount <= 0 || amount > 1_000_000) return null;
  if (currency && currency.toUpperCase() !== "INR") return null;
  return Math.round(amount);
}

export function parseProductHtml(html: string, pageUrl: string): UnfurledProduct {
  let jsonTitle = "";
  let jsonImage = "";
  let jsonPrice = "";
  let jsonCurrency = "";
  let jsonBrand = "";
  for (const match of html.matchAll(/<script[^>]+type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)) {
    try {
      const product = productNode(JSON.parse(match[1] ?? ""));
      if (!product) continue;
      jsonTitle = textOf(product.name);
      jsonImage = textOf(product.image);
      const offer = offerOf(product);
      jsonPrice = offer.amount;
      jsonCurrency = offer.currency;
      jsonBrand = textOf(product.brand);
      break;
    } catch {
      continue;
    }
  }

  const titleTag = html.match(/<title[^>]*>([^<]+)<\/title>/i)?.[1] ?? "";
  const title = cleanProductTitle(jsonTitle || meta(html, "og:title") || meta(html, "twitter:title") || decode(titleTag));
  const image = jsonImage || meta(html, "og:image") || meta(html, "twitter:image");
  const currency = (jsonCurrency || meta(html, "product:price:currency") || meta(html, "og:price:currency") || "").toUpperCase() || null;
  const amountRupees = rupeesFromPrice(jsonPrice || meta(html, "product:price:amount") || meta(html, "og:price:amount"), currency);
  const host = new URL(pageUrl).hostname.replace(/^www\./, "");
  const imageUrl = absoluteUrl(image, pageUrl).replace(/^http:\/\//, "https://");

  const knownShop = shopName(host);
  return {
    url: pageUrl,
    title: title.slice(0, 80),
    imageUrl,
    amountRupees,
    currency,
    merchant: (jsonBrand && jsonBrand.toLowerCase() !== host ? jsonBrand : knownShop || host).slice(0, 80),
    partial: false,
    detail: "",
  };
}

const SHOPS: { match: string; name: string; slug: RegExp }[] = [
  { match: "amazon.", name: "Amazon", slug: /^\/([^/]+)\/(?:dp|gp\/product)\//i },
  { match: "amzn.", name: "Amazon", slug: /^\/([^/]+)\/(?:dp|gp\/product)\//i },
  { match: "flipkart.com", name: "Flipkart", slug: /^\/([^/]+)\/p\//i },
  { match: "blinkit.com", name: "Blinkit", slug: /^\/prn\/([^/]+)/i },
  { match: "zeptonow.com", name: "Zepto", slug: /^\/pn\/([^/]+)/i },
  { match: "zepto.com", name: "Zepto", slug: /^\/pn\/([^/]+)/i },
  { match: "bigbasket.com", name: "BigBasket", slug: /^\/pd\/\d+\/([^/]+)/i },
  { match: "jiomart.com", name: "JioMart", slug: /^\/p\/(?:[^/]+\/)?([^/]+)/i },
  { match: "swiggy.com", name: "Swiggy Instamart", slug: /\/instamart\/(?:item|p)\/([^/]+)/i },
  { match: "myntra.com", name: "Myntra", slug: /\/([^/]+)\/\d+\/?$/i },
  { match: "nykaa.com", name: "Nykaa", slug: /\/([^/]+)\/p\/\d+/i },
  { match: "ajio.com", name: "Ajio", slug: /^\/(?:p|shop)\/([^/]+)/i },
  { match: "meesho.com", name: "Meesho", slug: /^\/p\/([^/]+)/i },
  { match: "croma.com", name: "Croma", slug: /^\/p\/([^/]+)/i },
  { match: "reliancedigital.in", name: "Reliance Digital", slug: /^\/p\/([^/]+)/i },
  { match: "tatacliq.com", name: "Tata CLiQ", slug: /^\/p\/([^/]+)/i },
  { match: "decathlon.in", name: "Decathlon", slug: /^\/p\/([^/]+)/i },
  { match: "firstcry.com", name: "FirstCry", slug: /^\/p\/([^/]+)/i },
];

export function shopName(host: string) {
  const normalized = host.replace(/^www\./, "").toLowerCase();
  return SHOPS.find((shop) => normalized.includes(shop.match))?.name ?? "";
}

function titleFromSlug(slug: string) {
  let words = "";
  try {
    words = decodeURIComponent(slug);
  } catch {
    words = slug;
  }
  words = words.replace(/\.(html?)$/i, "").replace(/[-_+]+/g, " ").replace(/\s+/g, " ").trim();
  if (words.length < 3 || /^\d+$/.test(words) || /^(dp|p|pd|prn|item)$/i.test(words)) return "";
  return words.replace(/\b([a-z])/g, (letter) => letter.toUpperCase()).slice(0, 80);
}

export function fallbackProduct(raw: string): UnfurledProduct | null {
  const safe = safeHttpUrl(raw);
  if (!safe) return null;
  const url = new URL(safe);
  const host = url.hostname.replace(/^www\./, "");
  const shop = SHOPS.find((item) => host.toLowerCase().includes(item.match));
  const merchant = shop?.name || host;
  const slug = shop ? url.pathname.match(shop.slug)?.[1] ?? "" : "";
  const title = slug.includes(".") ? "" : titleFromSlug(slug);
  if (!title) return null;
  return {
    url: safe,
    title,
    imageUrl: "",
    amountRupees: null,
    currency: null,
    merchant: merchant.slice(0, 80),
    partial: true,
    detail: `${merchant} didn't include a photo or a price. The link has the name, not the picture. Add a photo if you have one, type the price, and the link still opens the product.`,
  };
}

export function looksLikeBlockedPage(title: string, html: string) {
  const sample = `${title}\n${html.slice(0, 2500)}`.toLowerCase();
  return /captcha|robot check|access denied|just a moment|enable javascript|service unavailable|site maintenance|error page|too many requests|online shopping india|buy mobiles/.test(sample);
}

function cleanProductTitle(value: string) {
  return value.replace(/\s+/g, " ").replace(/\s+[|–—-]\s+.*$/, "").trim();
}

function absoluteUrl(value: string, pageUrl: string) {
  if (!value) return "";
  try {
    return safeHttpUrl(new URL(value, pageUrl).toString()) ?? "";
  } catch {
    return "";
  }
}

async function readPage(url: string, hops = 0): Promise<{ url: string; html: string }> {
  if (hops > 3) throw new ValidationError("That product page redirected too many times.");
  const safe = await assertPublicUrl(url);
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 8000);
  try {
    const response = await fetch(safe, {
      redirect: "manual",
      signal: controller.signal,
      headers: {
        accept: "text/html,application/xhtml+xml",
        "user-agent": "Mozilla/5.0 (compatible; PitchLinkPreview/1.0; +https://pitch.app)",
      },
    });
    if (response.status >= 300 && response.status < 400) {
      const location = response.headers.get("location");
      if (!location) throw new ValidationError("Could not read that product page.");
      return readPage(new URL(location, safe).toString(), hops + 1);
    }
    if (!response.ok) throw new ValidationError("Could not read that product page.");
    const type = response.headers.get("content-type") ?? "";
    if (!type.includes("html") && !type.includes("xml")) {
      throw new ValidationError("That page does not look like a product listing. Type the name and price instead.");
    }
    const bytes = new Uint8Array(await response.arrayBuffer());
    const html = new TextDecoder().decode(bytes.subarray(0, 1_000_000));
    return { url: safe, html };
  } catch (err) {
    if (err instanceof ValidationError) throw err;
    throw new ValidationError("Could not read that product page. Type the name and price instead.");
  } finally {
    clearTimeout(timer);
  }
}

export async function unfurlProduct(raw: string): Promise<UnfurledProduct> {
  const hinted = fallbackProduct(raw);
  try {
    const page = await readPage(raw);
    const product = parseProductHtml(page.html, page.url);
    if (product.imageUrl) {
      try {
        product.imageUrl = await assertPublicUrl(product.imageUrl);
      } catch {
        product.imageUrl = "";
      }
    }
    if (!product.title || looksLikeBlockedPage(product.title, page.html)) {
      if (hinted) return hinted;
      const shop = shopName(new URL(page.url).hostname) || "That shop";
      throw new ValidationError(`${shop} didn't send the product. Type the name and price. The link still opens it.`);
    }
    return product;
  } catch (err) {
    if (hinted && !(err instanceof ValidationError && err.message.startsWith("Links have"))) return hinted;
    if (err instanceof ValidationError) throw err;
    if (hinted) return hinted;
    throw new ValidationError("Could not read that product page. Type the name and price instead.");
  }
}
