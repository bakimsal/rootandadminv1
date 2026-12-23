// Katı XML ayrıştırıcılı ve izin listeli SVG temizleyici (spec 0200, R-3, D-2, D-6, AC-4, AC-5, SA-3).
// Yalnız durağan çizim öğeleri ve güvenli sunum öznitelikleri sıfırdan üretilir;
// bozuk XML, <!DOCTYPE>/<!ENTITY>, yabancı ad alanı veya pozitif boyutu olmayan SVG reddedilir.
import type { ProcessedMedia } from "./process-raster";
import { err, ok, type Result } from "./result";
import { MEDIA_EXTENSION_BY_TYPE, MEDIA_MIME_BY_TYPE } from "./sniff-type";

const SVG_NAMESPACE = "http://www.w3.org/2000/svg";
const MAX_SVG_DEPTH = 64;
const MAX_SVG_NODES = 10_000;
const MAX_SVG_EXPANDED_NODES = 10_000;
const MAX_SVG_DIMENSION = 100_000;

const INVALID_SVG_MESSAGE = "SVG dosyası geçersiz veya bozuk yapıda.";
const MISSING_SVG_SIZE_MESSAGE =
  "SVG dosyasının geçerli genişlik ve yüksekliği okunamadı.";
const EMPTY_SVG_MESSAGE =
  "SVG dosyasında temizlik sonrası geçerli bir çizim öğesi kalmadı.";

// Durağan çizim/yapı öğeleri izin listesi (`script`, `foreignObject`, `image`, `feImage`,
// `style`, `a`, `animate*`, `set` bilerek listede yoktur).
const ALLOWED_ELEMENTS = new Set([
  "svg",
  "g",
  "defs",
  "symbol",
  "use",
  "title",
  "desc",
  "path",
  "rect",
  "circle",
  "ellipse",
  "line",
  "polyline",
  "polygon",
  "text",
  "tspan",
  "clipPath",
  "mask",
  "pattern",
  "linearGradient",
  "radialGradient",
  "stop",
  "marker",
  "filter",
  "feBlend",
  "feColorMatrix",
  "feComponentTransfer",
  "feComposite",
  "feConvolveMatrix",
  "feDiffuseLighting",
  "feDisplacementMap",
  "feDistantLight",
  "feDropShadow",
  "feFlood",
  "feFuncA",
  "feFuncB",
  "feFuncG",
  "feFuncR",
  "feGaussianBlur",
  "feMerge",
  "feMergeNode",
  "feMorphology",
  "feOffset",
  "fePointLight",
  "feSpecularLighting",
  "feSpotLight",
  "feTile",
  "feTurbulence",
]);

const TEXT_CONTAINER_ELEMENTS = new Set(["text", "tspan", "title", "desc"]);

const INTERNAL_HREF_ELEMENTS = new Set([
  "use",
  "linearGradient",
  "radialGradient",
  "pattern",
]);

const ALLOWED_ATTRIBUTES = new Set([
  "id",
  "class",
  "viewBox",
  "width",
  "height",
  "preserveAspectRatio",
  "fill",
  "fill-opacity",
  "fill-rule",
  "stroke",
  "stroke-width",
  "stroke-linecap",
  "stroke-linejoin",
  "stroke-dasharray",
  "stroke-dashoffset",
  "stroke-miterlimit",
  "stroke-opacity",
  "opacity",
  "color",
  "d",
  "pathLength",
  "points",
  "x",
  "y",
  "z",
  "x1",
  "y1",
  "x2",
  "y2",
  "cx",
  "cy",
  "r",
  "fx",
  "fy",
  "fr",
  "rx",
  "ry",
  "dx",
  "dy",
  "transform",
  "vector-effect",
  "paint-order",
  "shape-rendering",
  "overflow",
  "gradientUnits",
  "gradientTransform",
  "spreadMethod",
  "offset",
  "stop-color",
  "stop-opacity",
  "patternUnits",
  "patternContentUnits",
  "patternTransform",
  "clipPathUnits",
  "maskUnits",
  "maskContentUnits",
  "mask-type",
  "filterUnits",
  "primitiveUnits",
  "color-interpolation",
  "color-interpolation-filters",
  "stdDeviation",
  "in",
  "in2",
  "result",
  "mode",
  "type",
  "values",
  "tableValues",
  "slope",
  "intercept",
  "amplitude",
  "exponent",
  "operator",
  "radius",
  "scale",
  "xChannelSelector",
  "yChannelSelector",
  "baseFrequency",
  "numOctaves",
  "seed",
  "stitchTiles",
  "order",
  "kernelMatrix",
  "divisor",
  "bias",
  "targetX",
  "targetY",
  "edgeMode",
  "kernelUnitLength",
  "preserveAlpha",
  "surfaceScale",
  "diffuseConstant",
  "specularConstant",
  "specularExponent",
  "lighting-color",
  "azimuth",
  "elevation",
  "pointsAtX",
  "pointsAtY",
  "pointsAtZ",
  "limitingConeAngle",
  "k1",
  "k2",
  "k3",
  "k4",
  "flood-color",
  "flood-opacity",
  "font-family",
  "font-size",
  "font-weight",
  "font-style",
  "text-anchor",
  "dominant-baseline",
  "letter-spacing",
  "word-spacing",
  "text-decoration",
  "rotate",
  "textLength",
  "lengthAdjust",
  "xml:space",
  "clip-path",
  "clip-rule",
  "mask",
  "filter",
  "marker-start",
  "marker-mid",
  "marker-end",
  "markerUnits",
  "markerWidth",
  "markerHeight",
  "refX",
  "refY",
  "orient",
  "href",
  "xlink:href",
  "style",
  "role",
  "aria-label",
  "aria-hidden",
  "focusable",
]);

const ALLOWED_STYLE_PROPERTIES = new Set([
  "fill",
  "fill-opacity",
  "fill-rule",
  "stroke",
  "stroke-width",
  "stroke-linecap",
  "stroke-linejoin",
  "stroke-dasharray",
  "stroke-dashoffset",
  "stroke-miterlimit",
  "stroke-opacity",
  "opacity",
  "color",
  "stop-color",
  "stop-opacity",
  "flood-color",
  "flood-opacity",
  "clip-path",
  "clip-rule",
  "mask",
  "filter",
  "transform",
  "font-family",
  "font-size",
  "font-weight",
  "font-style",
  "text-anchor",
  "dominant-baseline",
  "letter-spacing",
  "display",
  "visibility",
]);

type XmlNode =
  | {
      kind: "element";
      name: string;
      attrs: Map<string, string>;
      children: XmlNode[];
    }
  | { kind: "text"; value: string };

const XML_NAME_PATTERN = /^[A-Za-z_][A-Za-z0-9._:-]*$/;
const FRAGMENT_REF_PATTERN = /^#[A-Za-z0-9_.-]+$/;
const SAFE_URL_FUNC_PATTERN = /^url\(\s*['"]?(#[A-Za-z0-9_.-]+)['"]?\s*\)$/i;

function isValidXmlCodePoint(cp: number): boolean {
  return (
    cp === 0x09 ||
    cp === 0x0a ||
    cp === 0x0d ||
    (cp >= 0x20 && cp <= 0xd7ff) ||
    (cp >= 0xe000 && cp <= 0xfffd) ||
    (cp >= 0x10000 && cp <= 0x10ffff)
  );
}

function hasDisallowedControlChars(text: string): boolean {
  for (const ch of text) {
    const cp = ch.codePointAt(0)!;
    if (!isValidXmlCodePoint(cp) || cp === 0x7f) return true;
  }
  return false;
}

function decodeXmlEntities(raw: string): string | null {
  let out = "";
  let i = 0;
  while (i < raw.length) {
    const amp = raw.indexOf("&", i);
    if (amp === -1) {
      out += raw.slice(i);
      break;
    }
    out += raw.slice(i, amp);
    const semi = raw.indexOf(";", amp + 1);
    if (semi === -1) return null;
    const entity = raw.slice(amp + 1, semi);
    if (entity === "amp") out += "&";
    else if (entity === "lt") out += "<";
    else if (entity === "gt") out += ">";
    else if (entity === "quot") out += '"';
    else if (entity === "apos") out += "'";
    else if (/^#[0-9]{1,7}$/.test(entity)) {
      const cp = Number.parseInt(entity.slice(1), 10);
      if (!isValidXmlCodePoint(cp) || cp === 0x7f) return null;
      out += String.fromCodePoint(cp);
    } else if (/^#x[0-9a-fA-F]{1,6}$/.test(entity)) {
      const cp = Number.parseInt(entity.slice(2), 16);
      if (!isValidXmlCodePoint(cp) || cp === 0x7f) return null;
      out += String.fromCodePoint(cp);
    } else {
      return null;
    }
    i = semi + 1;
  }
  return out;
}

function isXmlSpace(ch: string): boolean {
  return ch === " " || ch === "\t" || ch === "\n" || ch === "\r";
}

function parseStrictXml(source: string): XmlNode | null {
  let pos = 0;
  const len = source.length;
  if (pos < len && source.charCodeAt(pos) === 0xfeff) pos++;

  const skipSpaces = () => {
    while (pos < len && isXmlSpace(source[pos])) pos++;
  };

  skipSpaces();

  // İsteğe bağlı tek XML bildirimi
  if (source.startsWith("<?xml", pos) && isXmlSpace(source[pos + 5] ?? "")) {
    const endDecl = source.indexOf("?>", pos + 6);
    if (endDecl === -1) return null;
    pos = endDecl + 2;
    skipSpaces();
  }

  let nodeCount = 0;
  const stack: Extract<XmlNode, { kind: "element" }>[] = [];
  let root: Extract<XmlNode, { kind: "element" }> | null = null;

  while (pos < len) {
    if (source[pos] === "<") {
      if (source.startsWith("<!--", pos)) {
        const endComment = source.indexOf("-->", pos + 4);
        if (endComment === -1) return null;
        pos = endComment + 3;
        continue;
      }

      // <!DOCTYPE, <!ENTITY, <![CDATA[ ve tüm <?...?> işlem yönergeleri reddedilir.
      if (source[pos + 1] === "!" || source[pos + 1] === "?") {
        return null;
      }

      // Kapanış etiketi
      if (source[pos + 1] === "/") {
        if (stack.length === 0) return null;
        pos += 2;
        const nameStart = pos;
        while (
          pos < len &&
          !isXmlSpace(source[pos]) &&
          source[pos] !== ">" &&
          source[pos] !== "/"
        ) {
          pos++;
        }
        const closeName = source.slice(nameStart, pos);
        skipSpaces();
        if (source[pos] !== ">") return null;
        pos++;
        const current = stack.pop()!;
        if (current.name !== closeName) return null;
        continue;
      }

      // Açılış etiketi (kök kapandıktan sonra ikinci kök etiket olamaz)
      if (root !== null && stack.length === 0) return null;

      pos++;
      const nameStart = pos;
      while (
        pos < len &&
        !isXmlSpace(source[pos]) &&
        source[pos] !== ">" &&
        source[pos] !== "/"
      ) {
        pos++;
      }
      const tagName = source.slice(nameStart, pos);
      if (!XML_NAME_PATTERN.test(tagName)) return null;

      nodeCount++;
      if (nodeCount > MAX_SVG_NODES) return null;

      const attrs = new Map<string, string>();
      while (pos < len) {
        skipSpaces();
        if (pos >= len) return null;
        if (
          source[pos] === ">" ||
          (source[pos] === "/" && source[pos + 1] === ">")
        ) {
          break;
        }

        const attrStart = pos;
        while (
          pos < len &&
          !isXmlSpace(source[pos]) &&
          source[pos] !== "=" &&
          source[pos] !== ">" &&
          source[pos] !== "/"
        ) {
          pos++;
        }
        const attrName = source.slice(attrStart, pos);
        if (!XML_NAME_PATTERN.test(attrName) || attrs.has(attrName)) {
          return null;
        }

        skipSpaces();
        if (source[pos] !== "=") return null;
        pos++;
        skipSpaces();

        const quote = source[pos];
        if (quote !== '"' && quote !== "'") return null;
        pos++;
        const valStart = pos;
        const valEnd = source.indexOf(quote, valStart);
        if (valEnd === -1) return null;
        const rawVal = source.slice(valStart, valEnd);
        if (rawVal.includes("<")) return null;
        const decodedVal = decodeXmlEntities(rawVal);
        if (decodedVal === null) return null;
        attrs.set(attrName, decodedVal);
        pos = valEnd + 1;
      }

      let selfClosing = false;
      if (source[pos] === "/") {
        selfClosing = true;
        pos++;
      }
      if (source[pos] !== ">") return null;
      pos++;

      const element: Extract<XmlNode, { kind: "element" }> = {
        kind: "element",
        name: tagName,
        attrs,
        children: [],
      };

      if (stack.length === 0) {
        root = element;
      } else {
        stack[stack.length - 1].children.push(element);
      }

      if (!selfClosing) {
        stack.push(element);
        if (stack.length > MAX_SVG_DEPTH) return null;
      }
    } else {
      const nextTag = source.indexOf("<", pos);
      const rawText =
        nextTag === -1 ? source.slice(pos) : source.slice(pos, nextTag);
      pos = nextTag === -1 ? len : nextTag;

      if (stack.length === 0) {
        // Kök dışında boşluk harici metin olamaz.
        if (rawText.trim().length > 0) return null;
        continue;
      }

      if (rawText.includes("]]>")) return null;
      const decodedText = decodeXmlEntities(rawText);
      if (decodedText === null) return null;
      stack[stack.length - 1].children.push({
        kind: "text",
        value: decodedText,
      });
    }
  }

  if (stack.length !== 0 || root === null) return null;
  return root;
}

function hasUnsafeValueTokens(value: string): boolean {
  // CSS kaçış dizileri (ör. u\72l(...)) ve CSS yorumları (ör. u/**/rl(...))
  // hem style hem sunum özniteliklerinde (fill, mask, clip-path, marker-*) dış istek gizleyebilir.
  if (value.includes("\\") || value.includes("/*")) {
    return true;
  }
  const compact = value.replaceAll(/[\s\u0000-\u001f]+/g, "").toLowerCase();
  return (
    compact.includes("javascript:") ||
    compact.includes("vbscript:") ||
    compact.includes("data:") ||
    compact.includes("http:") ||
    compact.includes("https:") ||
    compact.includes("file:") ||
    compact.includes("//") ||
    compact.includes("expression(") ||
    compact.includes("image-set(") ||
    /(?:^|[^a-z0-9_-])src\(/.test(compact) ||
    compact.includes("@import") ||
    compact.includes("-moz-binding") ||
    compact.includes("behavior:")
  );
}

function sanitizeUrlReferences(value: string): string | null {
  if (hasUnsafeValueTokens(value)) return null;
  if (!/url\s*\(/i.test(value)) return value;

  const trimmed = value.trim();
  const match = SAFE_URL_FUNC_PATTERN.exec(trimmed);
  if (!match) return null;
  return `url(${match[1]})`;
}

function sanitizeStyleAttribute(rawStyle: string): string | null {
  if (
    rawStyle.includes("/*") ||
    rawStyle.includes("\\") ||
    rawStyle.includes("@")
  ) {
    return null;
  }

  const cleanDecls: string[] = [];
  for (const part of rawStyle.split(";")) {
    const trimmed = part.trim();
    if (!trimmed) continue;
    const colon = trimmed.indexOf(":");
    if (colon === -1) continue;
    const prop = trimmed.slice(0, colon).trim().toLowerCase();
    const val = trimmed.slice(colon + 1).trim();
    if (!ALLOWED_STYLE_PROPERTIES.has(prop) || !val) continue;
    const safeVal = sanitizeUrlReferences(val);
    if (safeVal === null) continue;
    cleanDecls.push(`${prop}: ${safeVal}`);
  }

  return cleanDecls.length > 0 ? cleanDecls.join("; ") : null;
}

function sanitizeElement(
  node: Extract<XmlNode, { kind: "element" }>,
  isRoot: boolean,
): Extract<XmlNode, { kind: "element" }> | null {
  if (!ALLOWED_ELEMENTS.has(node.name)) return null;
  if (!isRoot && node.name === "svg") return null;

  const cleanAttrs = new Map<string, string>();
  if (isRoot) {
    const declaredNs = node.attrs.get("xmlns");
    if (declaredNs !== undefined && declaredNs.trim() !== SVG_NAMESPACE) {
      return null;
    }
    cleanAttrs.set("xmlns", SVG_NAMESPACE);
  }

  for (const [rawName, rawValue] of node.attrs) {
    if (rawName === "xmlns" || rawName.startsWith("xmlns:")) continue;
    if (rawName.toLowerCase().startsWith("on")) continue;
    if (!ALLOWED_ATTRIBUTES.has(rawName)) continue;

    if (rawName === "href" || rawName === "xlink:href") {
      if (!INTERNAL_HREF_ELEMENTS.has(node.name)) continue;
      const trimmedRef = rawValue.trim();
      if (!FRAGMENT_REF_PATTERN.test(trimmedRef)) continue;
      cleanAttrs.set("href", trimmedRef);
      continue;
    }

    if (rawName === "style") {
      const cleanStyle = sanitizeStyleAttribute(rawValue);
      if (cleanStyle !== null) cleanAttrs.set("style", cleanStyle);
      continue;
    }

    const safeValue = sanitizeUrlReferences(rawValue);
    if (safeValue === null) continue;
    cleanAttrs.set(rawName, safeValue);
  }

  if (node.name === "use" && !cleanAttrs.has("href")) {
    return null;
  }

  const cleanChildren: XmlNode[] = [];
  for (const child of node.children) {
    if (child.kind === "text") {
      if (TEXT_CONTAINER_ELEMENTS.has(node.name) && child.value.length > 0) {
        cleanChildren.push(child);
      }
    } else {
      const sanitizedChild = sanitizeElement(child, false);
      if (sanitizedChild !== null) cleanChildren.push(sanitizedChild);
    }
  }

  return {
    kind: "element",
    name: node.name,
    attrs: cleanAttrs,
    children: cleanChildren,
  };
}

function parsePositivePxLength(raw: string | undefined): number | null {
  if (!raw) return null;
  const match = /^(\d+(?:\.\d+)?|\.\d+)(?:px)?$/i.exec(raw.trim());
  if (!match) return null;
  const num = Number.parseFloat(match[1]);
  if (!Number.isFinite(num) || num <= 0) return null;
  const rounded = Math.round(num);
  return rounded >= 1 && rounded <= MAX_SVG_DIMENSION ? rounded : null;
}

function extractSvgDimensions(
  root: Extract<XmlNode, { kind: "element" }>,
): { width: number; height: number } | null {
  const directWidth = parsePositivePxLength(root.attrs.get("width"));
  const directHeight = parsePositivePxLength(root.attrs.get("height"));
  if (directWidth !== null && directHeight !== null) {
    return { width: directWidth, height: directHeight };
  }

  const viewBox = root.attrs.get("viewBox");
  if (!viewBox) return null;
  const parts = viewBox
    .trim()
    .split(/[\s,]+/)
    .map((part) => Number.parseFloat(part));
  if (parts.length !== 4 || parts.some((n) => !Number.isFinite(n))) {
    return null;
  }

  const [, , vbWidth, vbHeight] = parts;
  if (vbWidth <= 0 || vbHeight <= 0) return null;
  const width = directWidth ?? Math.round(vbWidth);
  const height = directHeight ?? Math.round(vbHeight);
  if (
    width < 1 ||
    height < 1 ||
    width > MAX_SVG_DIMENSION ||
    height > MAX_SVG_DIMENSION
  ) {
    return null;
  }
  return { width, height };
}

function escapeXmlAttr(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&apos;");
}

function escapeXmlText(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");
}

function serializeXml(node: XmlNode): string {
  if (node.kind === "text") return escapeXmlText(node.value);

  const attrParts: string[] = [];
  for (const [name, val] of node.attrs) {
    attrParts.push(`${name}="${escapeXmlAttr(val)}"`);
  }
  const attrStr = attrParts.length > 0 ? ` ${attrParts.join(" ")}` : "";
  if (node.children.length === 0) {
    return `<${node.name}${attrStr}/>`;
  }
  const inner = node.children.map(serializeXml).join("");
  return `<${node.name}${attrStr}>${inner}</${node.name}>`;
}

const INTERNAL_URL_REF_SCAN = /url\(\s*['"]?#([A-Za-z0-9_.-]+)['"]?\s*\)/gi;

type ElementNode = Extract<XmlNode, { kind: "element" }>;

function collectReferencedIds(attrs: Map<string, string>): string[] {
  const refs: string[] = [];
  const href = attrs.get("href");
  if (href && href.startsWith("#") && href.length > 1) {
    refs.push(href.slice(1));
  }
  for (const [name, val] of attrs) {
    if (name === "id" || name === "href") continue;
    for (const match of val.matchAll(INTERNAL_URL_REF_SCAN)) {
      if (match[1]) refs.push(match[1]);
    }
  }
  return refs;
}

// İç içe <use> ve url(#kimlik) başvurularında döngüleri, mükerrer id gölgelemelerini
// ve üstel genişleme bombalarını (SVG billion laughs) reddeder (SA-3, review M-2).
function validateExpandedSvgGraph(root: ElementNode): boolean {
  const elementsById = new Map<string, ElementNode>();

  const indexIds = (node: ElementNode): boolean => {
    const rawId = node.attrs.get("id");
    if (rawId !== undefined) {
      const trimmedId = rawId.trim();
      if (trimmedId.length === 0 || elementsById.has(trimmedId)) {
        return false;
      }
      elementsById.set(trimmedId, node);
    }
    for (const child of node.children) {
      if (child.kind === "element" && !indexIds(child)) {
        return false;
      }
    }
    return true;
  };

  if (!indexIds(root)) return false;

  const visiting = new Set<ElementNode>();
  const memo = new Map<ElementNode, { count: number; height: number }>();

  const measure = (
    node: ElementNode,
    callDepth: number,
  ): { count: number; height: number } | null => {
    if (callDepth > MAX_SVG_DEPTH || visiting.has(node)) {
      return null;
    }

    const cached = memo.get(node);
    if (cached !== undefined) {
      if (callDepth + cached.height - 1 > MAX_SVG_DEPTH) {
        return null;
      }
      return cached;
    }

    visiting.add(node);
    let total = 1;
    let maxChildHeight = 0;

    for (const child of node.children) {
      if (child.kind !== "element") continue;
      const sub = measure(child, callDepth + 1);
      if (sub === null) return null;
      total += sub.count;
      if (total > MAX_SVG_EXPANDED_NODES) return null;
      if (sub.height > maxChildHeight) maxChildHeight = sub.height;
    }

    for (const refId of collectReferencedIds(node.attrs)) {
      const target = elementsById.get(refId);
      if (!target) continue;
      const sub = measure(target, callDepth + 1);
      if (sub === null) return null;
      total += sub.count;
      if (total > MAX_SVG_EXPANDED_NODES) return null;
      if (sub.height > maxChildHeight) maxChildHeight = sub.height;
    }

    visiting.delete(node);
    const result = { count: total, height: maxChildHeight + 1 };
    if (result.height > MAX_SVG_DEPTH) return null;

    memo.set(node, result);
    return result;
  };

  return measure(root, 1) !== null;
}

export function sanitizeSvg(bytes: Uint8Array): Result<ProcessedMedia> {
  let source: string;
  try {
    source = new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  } catch {
    return err("VALIDATION", INVALID_SVG_MESSAGE);
  }

  if (hasDisallowedControlChars(source)) {
    return err("VALIDATION", INVALID_SVG_MESSAGE);
  }

  const parsed = parseStrictXml(source);
  if (parsed === null || parsed.kind !== "element" || parsed.name !== "svg") {
    return err("VALIDATION", INVALID_SVG_MESSAGE);
  }

  const declaredNs = parsed.attrs.get("xmlns");
  if (declaredNs !== undefined && declaredNs.trim() !== SVG_NAMESPACE) {
    return err("VALIDATION", INVALID_SVG_MESSAGE);
  }

  const sanitizedRoot = sanitizeElement(parsed, true);
  if (sanitizedRoot === null) {
    return err("VALIDATION", INVALID_SVG_MESSAGE);
  }

  if (sanitizedRoot.children.length === 0) {
    return err("VALIDATION", EMPTY_SVG_MESSAGE);
  }

  if (!validateExpandedSvgGraph(sanitizedRoot)) {
    return err("VALIDATION", INVALID_SVG_MESSAGE);
  }

  const dimensions = extractSvgDimensions(sanitizedRoot);
  if (dimensions === null) {
    return err("VALIDATION", MISSING_SVG_SIZE_MESSAGE);
  }

  const serialized = serializeXml(sanitizedRoot);
  const encodedBytes = new TextEncoder().encode(serialized);

  return ok({
    bytes: encodedBytes,
    width: dimensions.width,
    height: dimensions.height,
    mediaType: "SVG",
    mimeType: MEDIA_MIME_BY_TYPE.SVG,
    extension: MEDIA_EXTENSION_BY_TYPE.SVG,
  });
}
