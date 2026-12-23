// İlk baytlardan medya türü tespiti (spec 0200, R-1, AC-1, AC-2, BR-8, SA-3).
// Uzantı ve istemcinin bildirdiği Content-Type hiçbir zaman güvenilir kabul edilmez.

export type DetectedMediaType = "PNG" | "JPG" | "WEBP" | "SVG";

export const MEDIA_MIME_BY_TYPE: Record<DetectedMediaType, string> = {
  PNG: "image/png",
  JPG: "image/jpeg",
  WEBP: "image/webp",
  SVG: "image/svg+xml",
};

export const MEDIA_EXTENSION_BY_TYPE: Record<DetectedMediaType, string> = {
  PNG: "png",
  JPG: "jpg",
  WEBP: "webp",
  SVG: "svg",
};

const PNG_MAGIC = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a] as const;

function hasBytesAt(
  bytes: Uint8Array,
  offset: number,
  expected: readonly number[],
): boolean {
  if (bytes.byteLength < offset + expected.length) return false;
  for (let i = 0; i < expected.length; i++) {
    if (bytes[offset + i] !== expected[i]) return false;
  }
  return true;
}

function isXmlWhitespace(code: number): boolean {
  return code === 0x20 || code === 0x09 || code === 0x0a || code === 0x0d;
}

function skipXmlSpaces(text: string, index: number): number {
  let pos = index;
  while (pos < text.length && isXmlWhitespace(text.charCodeAt(pos))) {
    pos++;
  }
  return pos;
}

function looksLikeUtf8SvgRoot(bytes: Uint8Array): boolean {
  // UTF-16 / UTF-32 BOM ve null bayt içeren girdiler reddedilir.
  if (
    hasBytesAt(bytes, 0, [0xfe, 0xff]) ||
    hasBytesAt(bytes, 0, [0xff, 0xfe]) ||
    hasBytesAt(bytes, 0, [0x00, 0x00, 0xfe, 0xff])
  ) {
    return false;
  }
  for (let i = 0; i < bytes.byteLength; i++) {
    if (bytes[i] === 0x00) return false;
  }

  let text: string;
  try {
    text = new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  } catch {
    return false;
  }

  let pos = 0;
  if (text.charCodeAt(0) === 0xfeff) pos = 1;
  pos = skipXmlSpaces(text, pos);

  // İsteğe bağlı tek XML bildirimi: <?xml ... ?>
  if (text.startsWith("<?xml", pos)) {
    const afterDeclName = text.charCodeAt(pos + 5);
    if (!isXmlWhitespace(afterDeclName)) return false;
    const declEnd = text.indexOf("?>", pos + 6);
    if (declEnd === -1) return false;
    pos = skipXmlSpaces(text, declEnd + 2);
  }

  // Başlangıçtaki XML yorumlarını atla; başka bildirim (<!DOCTYPE vb.) kabul edilmez.
  while (text.startsWith("<!--", pos)) {
    const commentEnd = text.indexOf("-->", pos + 4);
    if (commentEnd === -1) return false;
    pos = skipXmlSpaces(text, commentEnd + 3);
  }

  if (!text.startsWith("<svg", pos)) return false;
  const nextChar = text.charCodeAt(pos + 4);
  return (
    isXmlWhitespace(nextChar) ||
    nextChar === 0x3e /* > */ ||
    nextChar === 0x2f /* / */
  );
}

export function detectMediaType(bytes: Uint8Array): DetectedMediaType | null {
  if (bytes.byteLength === 0) return null;

  if (hasBytesAt(bytes, 0, PNG_MAGIC)) {
    return "PNG";
  }

  if (
    bytes.byteLength >= 4 &&
    bytes[0] === 0xff &&
    bytes[1] === 0xd8 &&
    bytes[2] === 0xff
  ) {
    return "JPG";
  }

  if (
    bytes.byteLength >= 12 &&
    hasBytesAt(bytes, 0, [0x52, 0x49, 0x46, 0x46]) && // RIFF
    hasBytesAt(bytes, 8, [0x57, 0x45, 0x42, 0x50]) // WEBP
  ) {
    return "WEBP";
  }

  if (looksLikeUtf8SvgRoot(bytes)) {
    return "SVG";
  }

  return null;
}
