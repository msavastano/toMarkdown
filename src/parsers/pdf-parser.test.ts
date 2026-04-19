import { describe, it, expect } from 'vitest';
import { resolve } from 'node:path';
import { parsePdf } from './pdf-parser.js';

const projectRoot = resolve(import.meta.dirname, '..', '..');

describe('parsePdf', () => {
  it('extracts text from a text-based PDF', async () => {
    const result = await parsePdf(resolve(projectRoot, 'T_GRIFFITH_STRATEGIC_ATTACK.pdf'));
    expect(result.contentType).toBe('text');
    expect(result.content).toContain('Strategic Attack');
    expect(result.content).toContain('Electrical Systems');
    expect(result.warnings.some((w) => w.includes('lossy'))).toBe(true);
  }, 30_000);

  it('extracts embedded images from a PDF with figures', async () => {
    const result = await parsePdf(resolve(projectRoot, 'T_GRIFFITH_STRATEGIC_ATTACK.pdf'));
    const images = result.images ?? [];
    expect(images.length).toBeGreaterThan(0);
    expect(images[0].mimeType).toBe('image/png');
    expect(images[0].data.length).toBeGreaterThan(0);
    expect(images[0].pageNumber).toBeDefined();
  }, 30_000);

  it('falls back to OCR for image-based PDFs', async () => {
    const result = await parsePdf(resolve(projectRoot, 'src/__fixtures__/image-based.pdf'));
    expect(result.contentType).toBe('text');
    expect(result.warnings.some((w) => w.includes('OCR'))).toBe(true);
  }, 120_000);
});
