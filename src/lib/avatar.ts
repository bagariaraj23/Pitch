const JPEG = "image/jpeg";
const PNG = "image/png";
const WEBP = "image/webp";

export type AvatarType = typeof JPEG | typeof PNG | typeof WEBP;

const MAX_BYTES = 1_200_000;

export function sniffImage(bytes: Uint8Array): AvatarType | null {
  if (bytes.length > 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return JPEG;
  if (bytes.length > 8 && bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47) return PNG;
  if (
    bytes.length > 12 &&
    bytes[0] === 0x52 &&
    bytes[1] === 0x49 &&
    bytes[2] === 0x46 &&
    bytes[3] === 0x46 &&
    bytes[8] === 0x57 &&
    bytes[9] === 0x45 &&
    bytes[10] === 0x42 &&
    bytes[11] === 0x50
  ) {
    return WEBP;
  }
  return null;
}

function concat(parts: Uint8Array[]) {
  const size = parts.reduce((sum, part) => sum + part.length, 0);
  const out = new Uint8Array(size);
  let offset = 0;
  for (const part of parts) {
    out.set(part, offset);
    offset += part.length;
  }
  return out;
}

/** Drops EXIF and other comment blocks so a portrait does not carry a location. */
export function stripImageMetadata(bytes: Uint8Array): Uint8Array | null {
  const kind = sniffImage(bytes);
  if (!kind || bytes.length > MAX_BYTES) return null;
  if (kind === JPEG) return stripJpeg(bytes);
  if (kind === PNG) return stripPng(bytes);
  return bytes;
}

function stripJpeg(bytes: Uint8Array) {
  const parts: Uint8Array[] = [bytes.subarray(0, 2)];
  let i = 2;
  while (i + 1 < bytes.length) {
    if (bytes[i] !== 0xff) return null;
    while (i < bytes.length && bytes[i] === 0xff) i += 1;
    if (i >= bytes.length) return null;
    const marker = bytes[i];
    i += 1;
    if (marker === 0xd9) {
      parts.push(Uint8Array.of(0xff, 0xd9));
      return concat(parts);
    }
    if (marker === 0xda) {
      parts.push(Uint8Array.of(0xff, 0xda));
      parts.push(bytes.subarray(i));
      return concat(parts);
    }
    if (marker === 0x01 || (marker >= 0xd0 && marker <= 0xd7)) {
      parts.push(Uint8Array.of(0xff, marker));
      continue;
    }
    if (i + 1 >= bytes.length) return null;
    const length = (bytes[i] << 8) | bytes[i + 1];
    if (length < 2 || i + length > bytes.length) return null;
    const drop = marker >= 0xe1 && marker <= 0xef;
    if (!drop) parts.push(bytes.subarray(i - 2, i + length));
    i += length;
  }
  return null;
}

function stripPng(bytes: Uint8Array) {
  const signature = bytes.subarray(0, 8);
  const parts: Uint8Array[] = [signature];
  let i = 8;
  let sawIend = false;
  while (i + 12 <= bytes.length) {
    const length = new DataView(bytes.buffer, bytes.byteOffset + i, 4).getUint32(0);
    const type = String.fromCharCode(bytes[i + 4], bytes[i + 5], bytes[i + 6], bytes[i + 7]);
    const end = i + 12 + length;
    if (length > bytes.length || end > bytes.length) return null;
    const drop = type === "eXIf" || type === "tEXt" || type === "zTXt" || type === "iTXt" || type === "iCCP";
    if (!drop) parts.push(bytes.subarray(i, end));
    if (type === "IEND") sawIend = true;
    i = end;
  }
  return sawIend ? concat(parts) : null;
}
