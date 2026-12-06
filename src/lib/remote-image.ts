import { sniffImage, stripImageMetadata, type AvatarType } from "@/lib/avatar";
import { assertPublicUrl } from "@/lib/unfurl";

const MAX_BYTES = 1_200_000;

async function readImage(raw: string, hops: number): Promise<Uint8Array> {
  if (hops > 3) throw new Error("redirects");
  const safe = await assertPublicUrl(raw);
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 8000);
  try {
    const response = await fetch(safe, {
      redirect: "manual",
      signal: controller.signal,
      headers: { accept: "image/jpeg,image/png,image/webp" },
    });
    if (response.status >= 300 && response.status < 400) {
      const location = response.headers.get("location");
      if (!location) throw new Error("redirect");
      return readImage(new URL(location, safe).toString(), hops + 1);
    }
    if (!response.ok) throw new Error("status");
    const declared = Number(response.headers.get("content-length") || 0);
    if (declared > MAX_BYTES) throw new Error("big");
    const bytes = new Uint8Array(await response.arrayBuffer());
    if (bytes.length === 0 || bytes.length > MAX_BYTES) throw new Error("big");
    return bytes;
  } finally {
    clearTimeout(timer);
  }
}

/** Downloads a public product image and drops location metadata. Returns null when the host refuses or the file is not a picture. */
async function oneImage(raw: string): Promise<{ bytes: Uint8Array; type: AvatarType } | null> {
  const bytes = await readImage(raw, 0);
  const cleaned = stripImageMetadata(bytes);
  const type = cleaned ? sniffImage(cleaned) : null;
  if (!cleaned || !type) return null;
  return { bytes: cleaned, type };
}

export async function fetchPublicImage(raw: string): Promise<{ bytes: Uint8Array; type: AvatarType } | null> {
  if (!raw) return null;
  const urls = raw.startsWith("http://") ? [`https://${raw.slice("http://".length)}`, raw] : [raw];
  for (const url of urls) {
    try {
      const image = await oneImage(url);
      if (image) return image;
    } catch {
      continue;
    }
  }
  return null;
}
