import { sniffImage, stripImageMetadata, type AvatarType } from "@/lib/avatar";
import { pinnedGet, resolvePublicUrl } from "@/lib/unfurl";

const MAX_BYTES = 1_200_000;

async function readImage(raw: string, hops: number): Promise<Uint8Array> {
  if (hops > 3) throw new Error("redirects");
  const target = await resolvePublicUrl(raw);
  const response = await pinnedGet(target, { accept: "image/jpeg,image/png,image/webp" }, MAX_BYTES);
  if (response.status >= 300 && response.status < 400) {
    const location = response.headers.get("location");
    if (!location) throw new Error("redirect");
    return readImage(new URL(location, target.href).toString(), hops + 1);
  }
  if (response.status < 200 || response.status >= 300) throw new Error("status");
  if (response.body.length === 0) throw new Error("big");
  return response.body;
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
