import { describe, it, expect } from 'vitest';
import { resolve } from 'node:path';
import { convertToMarkdown } from './converter.js';

const fixture = (name: string) => resolve(import.meta.dirname, '__fixtures__', name);

describe('convertToMarkdown', () => {
  it('converts a text file to markdown (passthrough)', async () => {
    const result = await convertToMarkdown(fixture('sample.txt'));
    expect(result.sourceFormat).toBe('txt');
    expect(result.markdown).toContain('Hello World');
    expect(result.markdown).toContain('multiple paragraphs');
  });

  it('converts an HTML file to markdown', async () => {
    const result = await convertToMarkdown(fixture('sample.html'));
    expect(result.sourceFormat).toBe('html');
    expect(result.markdown).toContain('# Main Heading');
    expect(result.markdown).toContain('**bold**');
    expect(result.markdown).toContain('_italic_');
    expect(result.markdown).toMatch(/-\s+Item one/);
    expect(result.markdown).toContain('[link](https://example.com)');
  });

  it('throws on unsupported file format', async () => {
    await expect(convertToMarkdown('file.xyz')).rejects.toThrow('Unsupported file format');
  });

  it('throws on missing file', async () => {
    await expect(convertToMarkdown(fixture('nonexistent.txt'))).rejects.toThrow();
  });
});
