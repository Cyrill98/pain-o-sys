import { feather, recolor } from './recolor';

/** Paint the selected wall of a photo in `hex`. The mask has one byte per photo pixel. */
export async function repaint(original: Blob, mask: Uint8Array, hex: string): Promise<Blob> {
  const bitmap = await createImageBitmap(original);
  const canvas = document.createElement('canvas');
  const { width: w, height: h } = bitmap;
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  ctx.drawImage(bitmap, 0, 0);
  bitmap.close();
  if (mask.length !== w * h) throw new Error('mask does not match photo');
  const pixels = { data: ctx.getImageData(0, 0, w, h).data, width: w, height: h };
  const out = recolor(pixels, feather(mask, w, h, Math.max(1, Math.round(w / 500))), hex);
  ctx.putImageData(new ImageData(out.data as Uint8ClampedArray<ArrayBuffer>, w, h), 0, 0);
  return new Promise((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('toBlob failed'))), 'image/jpeg', 0.85),
  );
}
