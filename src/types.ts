export type SupportedFormat = 'pdf' | 'docx' | 'html' | 'txt';

export interface ExtractedImage {
  readonly data: Buffer;
  readonly name: string;
  readonly mimeType: string;
  readonly pageNumber?: number;
}

export interface ParseResult {
  readonly content: string;
  readonly contentType: 'text' | 'html';
  readonly warnings: readonly string[];
  readonly images?: readonly ExtractedImage[];
}

export interface ConversionResult {
  readonly markdown: string;
  readonly sourceFormat: SupportedFormat;
  readonly warnings: readonly string[];
  readonly images: readonly ExtractedImage[];
}

export type Parser = (filePath: string) => Promise<ParseResult>;
