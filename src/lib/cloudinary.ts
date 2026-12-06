import { v2 as cloudinary } from "cloudinary";
import { sniffImage } from "@/lib/avatar";

/** Assets for this app live in this folder of the Cloudinary product environment. */
export const CLOUDINARY_ROOT = "Uphaar";

const KINDS = ["avatars", "items"] as const;
export type MediaKind = (typeof KINDS)[number];

const SIGNED_FOR_SECONDS = 10 * 60;

function credential(name: "CLOUDINARY_CLOUD_NAME" | "CLOUDINARY_API_KEY" | "CLOUDINARY_API_SECRET") {
  const value = process.env[name]?.trim() ?? "";
  if (!value || value.startsWith("your_")) return "";
  return value;
}

export function cloudinaryConfigured() {
  return Boolean(credential("CLOUDINARY_CLOUD_NAME") && credential("CLOUDINARY_API_KEY") && credential("CLOUDINARY_API_SECRET"));
}

function applyConfig() {
  cloudinary.config({
    cloud_name: credential("CLOUDINARY_CLOUD_NAME"),
    api_key: credential("CLOUDINARY_API_KEY"),
    api_secret: credential("CLOUDINARY_API_SECRET"),
    secure: true,
  });
}

/** A stable id under Uphaar/avatars or Uphaar/items. The id cannot climb out of that folder. */
export function mediaPublicId(kind: MediaKind, id: string) {
  if (!/^[A-Za-z0-9_-]{1,80}$/.test(id)) return "";
  return `${CLOUDINARY_ROOT}/${kind}/${id}`;
}

export function signedImageUrl(publicId: string) {
  if (!cloudinaryConfigured()) return "";
  if (!publicId.startsWith(`${CLOUDINARY_ROOT}/`)) return "";
  const rest = publicId.slice(CLOUDINARY_ROOT.length + 1);
  const [kind, id] = rest.split("/");
  if (!KINDS.includes(kind as MediaKind) || !id || rest !== `${kind}/${id}`) return "";
  if (mediaPublicId(kind as MediaKind, id) !== publicId) return "";
  applyConfig();
  const expiresAt = Math.floor(Date.now() / 1000) + SIGNED_FOR_SECONDS;
  return cloudinary.url(publicId, {
    resource_type: "image",
    type: "authenticated",
    sign_url: true,
    secure: true,
    expires_at: expiresAt,
  });
}

/** Stores a checked JPEG, PNG, or WebP as a private asset. Returns the public id, or an empty string when Cloudinary is unset. */
export async function uploadPrivateImage(kind: MediaKind, id: string, bytes: Uint8Array, type: string) {
  const publicId = mediaPublicId(kind, id);
  if (!publicId || !cloudinaryConfigured()) return "";
  const mime = type === "image/png" ? "image/png" : type === "image/webp" ? "image/webp" : "image/jpeg";
  applyConfig();
  const uploaded = await cloudinary.uploader.upload(`data:${mime};base64,${Buffer.from(bytes).toString("base64")}`, {
    public_id: publicId,
    resource_type: "image",
    type: "authenticated",
    overwrite: true,
    invalidate: true,
    access_mode: "authenticated",
  });
  return uploaded.public_id === publicId ? publicId : "";
}

export async function destroyPrivateImage(publicId: string) {
  if (!publicId || !cloudinaryConfigured() || !signedImageUrl(publicId)) return;
  applyConfig();
  try {
    await cloudinary.uploader.destroy(publicId, { resource_type: "image", type: "authenticated", invalidate: true });
  } catch {
    // The database row is the access record. A leftover private asset is not served without it.
  }
}

/** A short-lived Cloudinary address when the file lives there, otherwise the bytes kept in the database. */
export function deliverStoredImage(input: { bytes: Uint8Array | null; type: string; publicId: string; shared: boolean }) {
  const remote = signedImageUrl(input.publicId);
  if (remote) {
    return new Response(null, {
      status: 302,
      headers: {
        location: remote,
        "cache-control": "private, no-store",
        "referrer-policy": "no-referrer",
        "x-content-type-options": "nosniff",
      },
    });
  }
  if (!input.bytes) return null;
  const sniffed = sniffImage(input.bytes);
  if (!sniffed) return null;
  return new Response(Buffer.from(input.bytes), {
    headers: {
      "content-type": sniffed,
      "cache-control": input.shared ? "public, max-age=300" : "private, no-store",
      "x-content-type-options": "nosniff",
      "cross-origin-resource-policy": input.shared ? "cross-origin" : "same-origin",
    },
  });
}
