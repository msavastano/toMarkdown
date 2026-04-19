import { readFile } from 'node:fs/promises';
import { createCanvas } from '@napi-rs/canvas';
import { log } from '../logger.js';
import type { ExtractedImage } from '../types.js';

const MIN_DIMENSION = 50;

const loadPdfjs = async () => {
  const pdfjsLib = await import('pdfjs-dist/legacy/build/pdf.mjs');
  return pdfjsLib;
};

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const getObj = (objs: any, name: string): Promise<any> =>
  new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(`Timeout getting object: ${name}`)), 10_000);
    objs.get(name, (data: unknown) => {
      clearTimeout(timer);
      resolve(data);
    });
  });

const pixelDataToPng = (
  data: Uint8ClampedArray,
  width: number,
  height: number,
  kind: number,
): Buffer => {
  const canvas = createCanvas(width, height);
  const ctx = canvas.getContext('2d');
  const imageData = ctx.createImageData(width, height);

  if (kind === 3) {
    // RGBA
    imageData.data.set(data);
  } else if (kind === 2) {
    // RGB — expand to RGBA
    for (let i = 0, j = 0; i < data.length; i += 3, j += 4) {
      imageData.data[j] = data[i];
      imageData.data[j + 1] = data[i + 1];
      imageData.data[j + 2] = data[i + 2];
      imageData.data[j + 3] = 255;
    }
  } else {
    // Grayscale or unknown — treat each byte as a gray value
    for (let i = 0, j = 0; i < data.length; i++, j += 4) {
      imageData.data[j] = data[i];
      imageData.data[j + 1] = data[i];
      imageData.data[j + 2] = data[i];
      imageData.data[j + 3] = 255;
    }
  }

  ctx.putImageData(imageData, 0, 0);
  return Buffer.from(canvas.toBuffer('image/png'));
};

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const drawableToPng = (drawable: any): Buffer | null => {
  const w = drawable.naturalWidth ?? drawable.width;
  const h = drawable.naturalHeight ?? drawable.height;
  if (!w || !h) return null;
  const canvas = createCanvas(w, h);
  const ctx = canvas.getContext('2d');
  ctx.drawImage(drawable, 0, 0);
  return Buffer.from(canvas.toBuffer('image/png'));
};

export const extractPdfImages = async (filePath: string): Promise<ExtractedImage[]> => {
  const pdfjsLib = await loadPdfjs();
  const buffer = await readFile(filePath);
  const data = new Uint8Array(buffer);

  const pdfDoc = await pdfjsLib.getDocument({ data, useSystemFonts: true }).promise;
  const totalPages = pdfDoc.numPages;
  const images: ExtractedImage[] = [];
  const seen = new Set<string>();

  for (let pageNum = 1; pageNum <= totalPages; pageNum++) {
    const page = await pdfDoc.getPage(pageNum);
    const opList = await page.getOperatorList();
    let imgIndex = 0;

    for (let i = 0; i < opList.fnArray.length; i++) {
      const fn = opList.fnArray[i];
      if (fn !== pdfjsLib.OPS.paintImageXObject) continue;

      const objName = opList.argsArray[i][0] as string;
      if (seen.has(`${pageNum}:${objName}`)) continue;
      seen.add(`${pageNum}:${objName}`);

      try {
        const imgObj = await getObj(page.objs, objName);

        let pngBuffer: Buffer | null = null;

        if (imgObj.data && typeof imgObj.width === 'number' && typeof imgObj.height === 'number') {
          if (imgObj.width < MIN_DIMENSION || imgObj.height < MIN_DIMENSION) continue;
          pngBuffer = pixelDataToPng(imgObj.data, imgObj.width, imgObj.height, imgObj.kind ?? 3);
        } else if (typeof imgObj.width === 'number' && typeof imgObj.height === 'number') {
          if (imgObj.width < MIN_DIMENSION || imgObj.height < MIN_DIMENSION) continue;
          pngBuffer = drawableToPng(imgObj);
        }

        if (!pngBuffer) continue;

        imgIndex++;
        images.push({
          data: pngBuffer,
          name: `page-${pageNum}-img-${imgIndex}.png`,
          mimeType: 'image/png',
          pageNumber: pageNum,
        });
      } catch {
        log.warn(`Failed to extract image "${objName}" from page ${pageNum}`);
      }
    }

    page.cleanup();
  }

  pdfDoc.destroy();
  log.info(`Extracted ${images.length} image(s) from PDF`);
  return images;
};
