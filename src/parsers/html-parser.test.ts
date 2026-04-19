import { describe, it, expect } from 'vitest';
import { resolve } from 'node:path';
import { parseHtml } from './html-parser.js';

const fixture = (name: string) => resolve(import.meta.dirname, '..', '__fixtures__', name);

describe('parseHtml', () => {
  it('reads an HTML file and returns it as html content', async () => {
    const result = await parseHtml(fixture('sample.html'));
    expect(result.contentType).toBe('html');
    expect(result.content).toContain('<h1>Main Heading</h1>');
    expect(result.content).toContain('<strong>bold</strong>');
    expect(result.warnings).toHaveLength(0);
  });
});
