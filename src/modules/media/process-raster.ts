// Raster görsellerin (PNG, JPG, WEBP) doğrulanması ve üst verisiz yeniden kodlanması
// (spec 0200, R-2, D-1, AC-1, AC-2, AC-3, SA-3).
import sharp from "sharp";
import { err, ok, type Result } from "./result";
import {
  MEDIA_EXTENSION_BY_TYPE,
  MEDIA_MIME_BY_TYPE,
  type DetectedMediaType,
} from "./sniff-type";

export const MAX_RASTER_DIMENSION = 8192;
export const MAX_RASTER_PIXELS = 40_000_000;

export type RasterMediaType = Exclude<DetectedMediaType, "SVG">;

export type ProcessedMedia = {
  bytes: Uint8Array;
  width: number;
  height: number;
  mediaType: DetectedMediaType;
  mimeType: string;
  extension: string;
};

const SHARP_FORMAT_BY_TYPE: Record<RasterMediaType, string> = {
  PNG: "png",
  JPG: "jpeg",
  WEBP: "webp",
};

const CORRUPT_IMAGE_MESSAGE =
  "Görsel dosyası bozuk veya desteklenmeyen biçimde.";
const DIMENSION_LIMIT_MESSAGE =
  "Görsel çözünürlüğü izin verilen sınırı (8192 px / 40 MP) aşıyor.";

function withinBounds(width: number | undefined, height: number | undefined) {
  return (
    typeof width === "number" &&
    typeof height === "number" &&
    Number.isInteger(width) &&
    Number.isInteger(height) &&
    width >= 1 &&
    height >= 1 &&
    width <= MAX_RASTER_DIMENSION &&
    height <= MAX_RASTER_DIMENSION &&
    width * height <= MAX_RASTER_PIXELS
  );
}

export async function processRasterImage(
  bytes: Uint8Array,
  detectedType: RasterMediaType,
): Promise<Result<ProcessedMedia>> {
  try {
    const decoder = sharp(bytes, {
      failOn: "error",
      limitInputPixels: MAX_RASTER_PIXELS,
      animated: false,
    });

    const metadata = await decoder.metadata();
    if (metadata.format !== SHARP_FORMAT_BY_TYPE[detectedType]) {
      return err("VALIDATION", CORRUPT_IMAGE_MESSAGE);
    }

    if (
      typeof metadata.width !== "number" ||
      typeof metadata.height !== "number" ||
      metadata.width < 1 ||
      metadata.height < 1
    ) {
      return err("VALIDATION", CORRUPT_IMAGE_MESSAGE);
    }

    if (!withinBounds(metadata.width, metadata.height)) {
      return err("VALIDATION", DIMENSION_LIMIT_MESSAGE);
    }

    // `rotate()` EXIF yönlendirmesini piksele uygular; `withMetadata()` çağrılmadığı için
    // EXIF, GPS/konum, XMP ve IPTC üst verilerinin tamamı silinir.
    const rotated = sharp(bytes, {
      failOn: "error",
      limitInputPixels: MAX_RASTER_PIXELS,
      animated: false,
    }).rotate();

    const encoded =
      detectedType === "PNG"
        ? rotated.png({ compressionLevel: 9 })
        : detectedType === "JPG"
          ? rotated.jpeg({ quality: 88, mozjpeg: true })
          : rotated.webp({ quality: 88 });

    const { data, info } = await encoded.toBuffer({ resolveWithObject: true });
    if (!withinBounds(info.width, info.height) || data.byteLength === 0) {
      return err("VALIDATION", DIMENSION_LIMIT_MESSAGE);
    }

    return ok({
      bytes: new Uint8Array(data.buffer, data.byteOffset, data.byteLength),
      width: info.width,
      height: info.height,
      mediaType: detectedType,
      mimeType: MEDIA_MIME_BY_TYPE[detectedType],
      extension: MEDIA_EXTENSION_BY_TYPE[detectedType],
    });
  } catch (error) {
    const internalMessage = error instanceof Error ? error.message : "";
    if (/pixel limit/i.test(internalMessage)) {
      return err("VALIDATION", DIMENSION_LIMIT_MESSAGE);
    }
    return err("VALIDATION", CORRUPT_IMAGE_MESSAGE);
  }
}
