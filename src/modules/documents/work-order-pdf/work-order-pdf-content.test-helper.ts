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

function readFontMaps(pdf: PDFDocument, pageIndex: number): Map<string, GlyphMap> {
  const resources = pdf.getPage(pageIndex).node.Resources();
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
export function readPageText(pdf: PDFDocument, pageIndex: number): string {
  const contents = pdf.getPage(pageIndex).node.Contents();
  if (!(contents instanceof PDFArray)) return "";

  const fontMaps = readFontMaps(pdf, pageIndex);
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

export function readFirstPageText(pdf: PDFDocument): string {
  return readPageText(pdf, 0);
}

export function readPageTextPositions(pdf: PDFDocument, pageIndex: number): number[] {
  const contents = pdf.getPage(pageIndex).node.Contents();
  if (!(contents instanceof PDFArray)) return [];
  const positions: number[] = [];
  for (let index = 0; index < contents.size(); index += 1) {
    const stream = pdf.context.lookup(contents.get(index), PDFStream);
    for (const match of decodeCompressedStream(stream).matchAll(/1 0 0 1 [-\d.]+ ([-\d.]+) Tm/g)) {
      if (match[1] !== undefined) positions.push(Number(match[1]));
    }
  }
  return positions;
}
