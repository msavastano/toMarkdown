import { readFile } from 'node:fs/promises';
import { createCanvas } from '@napi-rs/canvas';
import { createWorker } from 'tesseract.js';
import { log } from '../logger.js';

const loadPdfjs = async () => {
  const pdfjsLib = await import('pdfjs-dist/legacy/build/pdf.mjs');
  return pdfjsLib;
};

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const renderPageToImage = async (page: any, scale = 2): Promise<Buffer> => {
  const viewport = page.getViewport({ scale });
  const canvas = createCanvas(viewport.width, viewport.height);
  const context = canvas.getContext('2d');

  await page.render({
    canvasContext: context,
    viewport,
  }).promise;

  return Buffer.from(canvas.toBuffer('image/png'));
};

export const ocrPdf = async (filePath: string): Promise<string> => {
  const pdfjsLib = await loadPdfjs();
  const buffer = await readFile(filePath);
  const data = new Uint8Array(buffer);

  const pdfDoc = await pdfjsLib.getDocument({
    data,
    useSystemFonts: true,
  }).promise;
  const totalPages = pdfDoc.numPages;

  log.info(`OCR: processing ${totalPages} page(s)...`);

  const worker = await createWorker('eng');
  const pages: string[] = [];

  for (let i = 1; i <= totalPages; i++) {
    log.info(`OCR: page ${i}/${totalPages}`);
    const page = await pdfDoc.getPage(i);
    const imageBuffer = await renderPageToImage(page);
    const result = await worker.recognize(imageBuffer);
    pages.push(result.data.text.trim());
  }

  await worker.terminate();

  return pages.filter((text) => text.length > 0).join('\n\n---\n\n');
};
