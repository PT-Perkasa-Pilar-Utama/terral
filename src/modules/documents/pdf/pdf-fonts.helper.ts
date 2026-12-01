import { join } from "node:path";
import fontkit from "@pdf-lib/fontkit";
import { StandardFonts } from "pdf-lib";
import type { PDFDocument, PDFFont } from "pdf-lib";

export type DocumentFonts = {
  regular: PDFFont;
  medium: PDFFont;
  semiBold: PDFFont;
  bold: PDFFont;
  extraBold: PDFFont;
  italic: PDFFont;
  monoBold: PDFFont;
};

type FontFileKey = keyof DocumentFonts;

const FONT_FILE_NAMES: Record<FontFileKey, string> = {
  regular: "OpenSans-Regular.ttf",
  medium: "OpenSans-Medium.ttf",
  semiBold: "OpenSans-SemiBold.ttf",
  bold: "OpenSans-Bold.ttf",
  extraBold: "OpenSans-ExtraBold.ttf",
  italic: "OpenSans-Italic.ttf",
  monoBold: "Inconsolata-Bold.ttf",
};

const fontBytesCache = new Map<FontFileKey, Uint8Array | null>();

async function loadFontBytes(key: FontFileKey): Promise<Uint8Array | null> {
  if (fontBytesCache.has(key)) {
    return fontBytesCache.get(key) ?? null;
  }

  const fontPath = join(process.cwd(), "public", "fonts", FONT_FILE_NAMES[key]);
  const file = Bun.file(fontPath);
  if (!(await file.exists())) {
    fontBytesCache.set(key, null);
    return null;
  }

  const bytes = new Uint8Array(await file.arrayBuffer());
  fontBytesCache.set(key, bytes);
  return bytes;
}

async function embedOrFallback(
  pdfDoc: PDFDocument,
  key: FontFileKey,
  fallback: StandardFonts,
): Promise<PDFFont> {
  const bytes = await loadFontBytes(key);
  if (bytes) {
    return pdfDoc.embedFont(bytes, { subset: true });
  }
  return pdfDoc.embedFont(fallback);
}

/**
 * Registers fontkit on the PDFDocument and embeds cached static OFL sans-serif (Open Sans)
 * and monospace (Inconsolata) fonts with glyph subsetting, falling back to StandardFonts
 * if bundled font files are absent.
 */
export async function embedDocumentFonts(pdfDoc: PDFDocument): Promise<DocumentFonts> {
  pdfDoc.registerFontkit(fontkit);

  const [regular, medium, semiBold, bold, extraBold, italic, monoBold] = await Promise.all([
    embedOrFallback(pdfDoc, "regular", StandardFonts.Helvetica),
    embedOrFallback(pdfDoc, "medium", StandardFonts.Helvetica),
    embedOrFallback(pdfDoc, "semiBold", StandardFonts.HelveticaBold),
    embedOrFallback(pdfDoc, "bold", StandardFonts.HelveticaBold),
    embedOrFallback(pdfDoc, "extraBold", StandardFonts.HelveticaBold),
    embedOrFallback(pdfDoc, "italic", StandardFonts.HelveticaOblique),
    embedOrFallback(pdfDoc, "monoBold", StandardFonts.CourierBold),
  ]);

  return {
    regular,
    medium,
    semiBold,
    bold,
    extraBold,
    italic,
    monoBold,
  };
}
