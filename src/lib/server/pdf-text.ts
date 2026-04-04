import { PDFParse } from "pdf-parse";

type ExtractedPage = {
  pageNumber: number;
  lines: string[];
};

function normalizeWhitespace(value: string): string {
  return value.replace(/\s+/g, " ").trim();
}

export async function extractPdfTextPages(pdfBuffer: Buffer): Promise<ExtractedPage[]> {
  const parser = new PDFParse({ data: pdfBuffer });

  try {
    const result = await parser.getText();
    return result.pages.map((page) => ({
      pageNumber: page.num,
      lines: page.text
        .split(/\r?\n+/)
        .map((line) => normalizeWhitespace(line))
        .filter(Boolean),
    }));
  } finally {
    await parser.destroy();
  }
}
