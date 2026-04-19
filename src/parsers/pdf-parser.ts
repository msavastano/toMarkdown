import { readFile } from 'node:fs/promises';
import pdfParse from 'pdf-parse';
import { ocrPdf } from './pdf-ocr.js';
import { extractPdfImages } from './pdf-images.js';
import { log } from '../logger.js';
import type { ParseResult } from '../types.js';

const CHARS_PER_PAGE_THRESHOLD = 50;

const isTextSparse = (text: string, numPages: number): boolean => {
  const trimmed = text.trim();
  if (!trimmed) return true;
  return trimmed.length / Math.max(numPages, 1) < CHARS_PER_PAGE_THRESHOLD;
};

export const parsePdf = async (filePath: string): Promise<ParseResult> => {
  const buffer = await readFile(filePath);
  const data = await pdfParse(buffer);
  const warnings: string[] = [];

  if (isTextSparse(data.text, data.numpages)) {
    log.info('PDF has little or no extractable text. Falling back to OCR...');
    warnings.push('Used OCR to extract text from image-based PDF. Results may vary.');
    const ocrText = await ocrPdf(filePath);
    if (!ocrText.trim()) {
      warnings.push('OCR produced no text. The PDF may contain non-text content.');
    }
    return { content: ocrText, contentType: 'text', warnings };
  }

  warnings.push('PDF text extraction is lossy. Headings, bold, and formatting may not be preserved.');

  const images = await extractPdfImages(filePath);
  return { content: data.text, contentType: 'text', warnings, images };
};
