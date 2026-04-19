import { describe, it, expect } from 'vitest';
import { resolve } from 'node:path';
import { parseText } from './text-parser.js';

const fixture = (name: string) => resolve(import.meta.dirname, '..', '__fixtures__', name);

describe('parseText', () => {
  it('reads a text file and returns it as text content', async () => {
    const result = await parseText(fixture('sample.txt'));
    expect(result.contentType).toBe('text');
    expect(result.content).toContain('Hello World');
    expect(result.content).toContain('multiple paragraphs');
    expect(result.warnings).toHaveLength(0);
  });

  it('throws on a missing file', async () => {
    await expect(parseText(fixture('nonexistent.txt'))).rejects.toThrow();
  });
});
