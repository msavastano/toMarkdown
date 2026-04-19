import express, { Request, Response } from 'express';
import multer from 'multer';
import archiver from 'archiver';
import { extname, join, basename } from 'node:path';
import { existsSync } from 'node:fs';
import { mkdir, unlink } from 'node:fs/promises';
import { convertToMarkdown } from './converter.js';
import { log, logEmitter } from './logger.js';

const __dirname = new URL('.', import.meta.url).pathname;

const app = express();
const port = 8080;

// Set up temp upload directory
const uploadDir = join(process.cwd(), 'uploads');
if (!existsSync(uploadDir)) {
  await mkdir(uploadDir, { recursive: true });
}

const storage = multer.diskStorage({
  destination: uploadDir,
  filename: (req, file, cb) => {
    // Preserve extension so doc2md determines the format correctly
    cb(null, `${Date.now()}-${file.originalname}`);
  },
});
const upload = multer({ storage });

app.use(express.static(join(process.cwd(), 'public')));

app.get('/api/logs', (req: Request, res: Response) => {
  res.writeHead(200, {
    'Content-Type': 'text/event-stream',
    'Cache-Control': 'no-cache',
    Connection: 'keep-alive',
  });
  
  // Send an initial ping to establish connection
  res.write('data: {"message":"Connected to logs"}\n\n');

  const onLog = (event: { level: string; message: string }) => {
    res.write(`data: ${JSON.stringify(event)}\n\n`);
  };

  logEmitter.on('log', onLog);

  req.on('close', () => {
    logEmitter.off('log', onLog);
  });
});

const resolvePlaceholders = (markdown: string, relativePath: string): string =>
  markdown.replace(/\{\{img:([^}]+)\}\}/g, `${relativePath}/$1`);

app.post('/api/convert', upload.single('file'), async (req: Request, res: Response) => {
  if (!req.file) {
    res.status(400).send('No file uploaded.');
    return;
  }

  const inputPath = req.file.path;
  const originalName = req.file.originalname;
  const stem = basename(originalName).replace(/\.[^.]+$/, '');
  
  try {
    log.info(`Received API conversion request: ${originalName}`);
    
    // Call the original converter
    const result = await convertToMarkdown(inputPath);

    for (const warning of result.warnings) {
      log.warn(warning);
    }

    let markdown = result.markdown;
    
    // If no images, just return the standalone markdown
    if (result.images.length === 0) {
      log.info(`Conversion complete. Returning .md file directly.`);
      res.setHeader('Content-Type', 'text/markdown');
      res.setHeader('Content-Disposition', `attachment; filename="${stem}.md"`);
      res.send(markdown);
    } else {
      // If there are images, create a ZIP file using archiver
      log.info(`Extracted ${result.images.length} images. Zipping content...`);
      const imagesDirName = `${stem}_images`;
      markdown = resolvePlaceholders(markdown, `./${imagesDirName}`);

      res.setHeader('Content-Type', 'application/zip');
      res.setHeader('Content-Disposition', `attachment; filename="${stem}.zip"`);

      const archive = archiver('zip', { zlib: { level: 9 } });

      archive.on('error', (err) => {
        log.error(`Archiver error: ${err.message}`);
        if (!res.headersSent) res.status(500).send('Archiver Error');
      });

      // Pipe the zip archive right to the response
      archive.pipe(res);

      archive.append(markdown, { name: `${stem}.md` });

      for (const img of result.images) {
        archive.append(img.data, { name: `${imagesDirName}/${img.name}` });
      }

      await archive.finalize();
      log.info(`Conversion complete. Streamed zip archive.`);
    }
  } catch (error) {
    const msg = error instanceof Error ? error.message : String(error);
    log.error(`Conversion failed: ${msg}`);
    if (!res.headersSent) {
      res.status(500).send(msg);
    }
  } finally {
    // Cleanup the uploaded file
    try {
      await unlink(inputPath);
    } catch (cleanupErr) {
      log.error(`Failed to cleanup temp file: ${inputPath}`);
    }
  }
});

app.listen(port, () => {
  log.info(`doc2md Web UI running at http://localhost:${port}`);
});
