import { extname } from 'node:path';
import TurndownService from 'turndown';
import { parseText, parseHtml, parseDocx, parsePdf } from './parsers/index.js';
import type { SupportedFormat, ConversionResult, ExtractedImage, Parser } from './types.js';

const EXTENSION_MAP: ReadonlyMap<string, SupportedFormat> = new Map([
  ['.pdf', 'pdf'],
  ['.docx', 'docx'],
  ['.html', 'html'],
  ['.htm', 'html'],
  ['.txt', 'txt'],
  ['.text', 'txt'],
  ['.md', 'txt'],
  ['.markdown', 'txt'],
]);

const PARSER_MAP: ReadonlyMap<SupportedFormat, Parser> = new Map([
  ['txt', parseText],
  ['html', parseHtml],
  ['docx', parseDocx],
  ['pdf', parsePdf],
]);

const detectFormat = (filePath: string): SupportedFormat => {
  const ext = extname(filePath).toLowerCase();
  const format = EXTENSION_MAP.get(ext);
  if (!format) {
    const supported = [...EXTENSION_MAP.keys()].join(', ');
    throw new Error(`Unsupported file format: "${ext}". Supported: ${supported}`);
  }
  return format;
};

const createTurndown = (): TurndownService => {
  const turndown = new TurndownService({
    headingStyle: 'atx',
    codeBlockStyle: 'fenced',
    bulletListMarker: '-',
  });
  return turndown;
};

const appendUnreferencedImages = (markdown: string, images: readonly ExtractedImage[]): string => {
  const unreferenced = images.filter((img) => !markdown.includes(`{{img:${img.name}}}`));
  if (unreferenced.length === 0) return markdown;

  let result = markdown + '\n\n---\n\n';
  let currentPage: number | undefined;

  for (const img of unreferenced) {
    if (img.pageNumber !== undefined && img.pageNumber !== currentPage) {
      currentPage = img.pageNumber;
      result += `**Page ${currentPage}:**\n\n`;
    }
    result += `![${img.name}]({{img:${img.name}}})\n\n`;
  }

  return result;
};

export const convertToMarkdown = async (filePath: string): Promise<ConversionResult> => {
  const sourceFormat = detectFormat(filePath);
  const parser = PARSER_MAP.get(sourceFormat);
  if (!parser) {
    throw new Error(`No parser registered for format: ${sourceFormat}`);
  }

  const parseResult = await parser(filePath);
  const images = parseResult.images ?? [];

  let markdown: string;
  if (parseResult.contentType === 'html') {
    const turndown = createTurndown();
    markdown = turndown.turndown(parseResult.content);
  } else {
    markdown = parseResult.content;
  }

  if (images.length > 0) {
    markdown = appendUnreferencedImages(markdown, images);
  }

  return {
    markdown,
    sourceFormat,
    warnings: parseResult.warnings,
    images,
  };
};
