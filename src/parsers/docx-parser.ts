import mammoth from 'mammoth';
import type { ExtractedImage, ParseResult } from '../types.js';

export const parseDocx = async (filePath: string): Promise<ParseResult> => {
  const images: ExtractedImage[] = [];
  let imgIndex = 0;

  const result = await mammoth.convertToHtml(
    { path: filePath },
    {
      convertImage: mammoth.images.imgElement(async (image) => {
        const buffer = await image.read();
        imgIndex++;
        const ext = (image.contentType ?? 'image/png').split('/')[1] || 'png';
        const name = `docx-img-${imgIndex}.${ext}`;

        images.push({
          data: Buffer.from(buffer),
          name,
          mimeType: image.contentType ?? 'image/png',
        });

        return { src: `{{img:${name}}}` };
      }),
    },
  );

  const warnings = result.messages
    .filter((msg) => msg.type === 'warning')
    .map((msg) => msg.message);

  return { content: result.value, contentType: 'html', warnings, images };
};
