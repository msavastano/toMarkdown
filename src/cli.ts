#!/usr/bin/env node

import { resolve, basename, dirname, join } from 'node:path';
import { writeFile, mkdir } from 'node:fs/promises';
import { Command } from 'commander';
import { convertToMarkdown } from './converter.js';
import { log } from './logger.js';
import type { ExtractedImage } from './types.js';

const deriveOutputPath = (inputPath: string): string => {
  const dir = dirname(inputPath);
  const name = basename(inputPath).replace(/\.[^.]+$/, '');
  return join(dir, `${name}.md`);
};

const saveImages = async (
  images: readonly ExtractedImage[],
  outputPath: string,
): Promise<{ imagesDir: string; relativePath: string }> => {
  const dir = dirname(outputPath);
  const stem = basename(outputPath).replace(/\.[^.]+$/, '');
  const imagesDir = join(dir, `${stem}_images`);
  const relativePath = `./${stem}_images`;

  await mkdir(imagesDir, { recursive: true });

  for (const img of images) {
    await writeFile(join(imagesDir, img.name), img.data);
  }

  return { imagesDir, relativePath };
};

const resolvePlaceholders = (markdown: string, relativePath: string): string =>
  markdown.replace(/\{\{img:([^}]+)\}\}/g, `${relativePath}/$1`);

const run = async (): Promise<void> => {
  const program = new Command();

  program
    .name('doc2md')
    .description('Convert documents to Markdown locally')
    .version('1.0.0')
    .argument('<input-file>', 'Path to the document to convert')
    .option('-o, --output <path>', 'Output file path (defaults to <input-name>.md)')
    .action(async (inputFile: string, options: { output?: string }) => {
      const inputPath = resolve(inputFile);
      const outputPath = options.output
        ? resolve(options.output)
        : deriveOutputPath(inputPath);

      log.info(`Converting: ${inputPath}`);

      const result = await convertToMarkdown(inputPath);

      for (const warning of result.warnings) {
        log.warn(warning);
      }

      let { markdown } = result;

      if (result.images.length > 0) {
        const { imagesDir, relativePath } = await saveImages(result.images, outputPath);
        markdown = resolvePlaceholders(markdown, relativePath);
        log.info(`Saved ${result.images.length} image(s) to: ${imagesDir}`);
      }

      await writeFile(outputPath, markdown, 'utf-8');
      log.info(`Written: ${outputPath} (source format: ${result.sourceFormat})`);
    });

  await program.parseAsync(process.argv);
};

run().catch((err: unknown) => {
  const message = err instanceof Error ? err.message : String(err);
  log.error(message);
  process.exit(1);
});
