import { readFile } from 'node:fs/promises';
import type { ParseResult } from '../types.js';

export const parseText = async (filePath: string): Promise<ParseResult> => {
  const content = await readFile(filePath, 'utf-8');
  return { content, contentType: 'text', warnings: [] };
};
