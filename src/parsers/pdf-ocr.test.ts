import { describe, it, expect } from 'vitest';
import { createWorker } from 'tesseract.js';
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';

const fixture = (name: string) => resolve(import.meta.dirname, '..', '__fixtures__', name);

describe('OCR pipeline', () => {
  it('extracts text from a PNG image via tesseract', async () => {
    const buf = await readFile(fixture('test-image.png'));
    const worker = await createWorker('eng');
    const result = await worker.recognize(buf);
    await worker.terminate();

    expect(result.data.text).toContain('OCR Test Document');
    expect(result.data.text).toContain('image');
  }, 60_000);
});
