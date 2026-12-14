import { PDFArray, PDFDict, PDFName, PDFStream } from "pdf-lib";
import type { PDFDocument } from "pdf-lib";
import { inflateSync } from "node:zlib";

type GlyphMap = Map<string, string>;

function decodeCompressedStream(stream: PDFStream): string {
  return new TextDecoder().decode(inflateSync(stream.getContents()));
}

function readGlyphMap(pdf: PDFDocument, font: PDFDict): GlyphMap {
  const toUnicode = font.get(PDFName.of("ToUnicode"));
  if (!toUnicode) return new Map();

  const stream = pdf.context.lookup(toUnicode, PDFStream);
  const entries = [...decodeCompressedStream(stream).matchAll(/<([0-9A-F]{4})> <([0-9A-F]{4})>/g)];
  const mappings: Array<[string, string]> = [];

  for (const entry of entries) {
    const characterId = entry[1];
    const unicode = entry[2];
    if (characterId === undefined || unicode === undefined) continue;
    mappings.push([characterId, String.fromCharCode(Number.parseInt(unicode, 16))]);
  }

  return new Map(mappings);
}

function readFontMaps(pdf: PDFDocument): Map<string, GlyphMap> {
  const resources = pdf.getPage(0).node.Resources();
  if (!resources) return new Map();

  const fontDictionaryRef = resources.get(PDFName.of("Font"));
  if (!fontDictionaryRef) return new Map();

  const fontDictionary = pdf.context.lookup(fontDictionaryRef, PDFDict);
  return new Map(
    fontDictionary
      .entries()
      .map(([fontName, fontRef]) => [
        fontName.toString(),
        readGlyphMap(pdf, pdf.context.lookup(fontRef, PDFDict)),
      ]),
  );
}

function decodeGlyphs(glyphs: string, glyphMap: GlyphMap): string {
  return (glyphs.match(/.{4}/g) ?? []).map((glyph) => glyphMap.get(glyph) ?? "").join("");
}

/**
 * Extracts searchable text from the first generated PDF page so document-content
 * assertions remain tied to the actual PDF bytes rather than renderer internals.
 */
export function readFirstPageText(pdf: PDFDocument): string {
  const contents = pdf.getPage(0).node.Contents();
  if (!(contents instanceof PDFArray)) return "";

  const fontMaps = readFontMaps(pdf);
  let currentFont: GlyphMap = new Map();
  let text = "";

  for (let index = 0; index < contents.size(); index += 1) {
    const stream = pdf.context.lookup(contents.get(index), PDFStream);
    for (const line of decodeCompressedStream(stream).split("\n")) {
      const fontName = line.match(/^\/(\S+)\s+.* Tf$/)?.[1];
      if (fontName !== undefined) {
        currentFont = fontMaps.get(`/${fontName}`) ?? new Map();
      }

      const glyphs = line.match(/^<([0-9A-F]+)> Tj$/)?.[1];
      if (glyphs !== undefined) {
        text += `${decodeGlyphs(glyphs, currentFont)} `;
      }
    }
  }

  return text;
}
