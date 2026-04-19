import { readFile } from 'node:fs/promises';
import type { ParseResult } from '../types.js';

export const parseHtml = async (filePath: string): Promise<ParseResult> => {
  const content = await readFile(filePath, 'utf-8');
  return { content, contentType: 'html', warnings: [] };
};
