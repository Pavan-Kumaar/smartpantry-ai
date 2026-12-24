export interface CompressedImageResult {
  dataUrl: string;
  blob: Blob;
  width: number;
  height: number;
}

export async function compressImageFile(
  file: File,
  maxWidth = 640,
  quality = 0.8
): Promise<CompressedImageResult> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, maxWidth / bitmap.width);
  const width = Math.max(1, Math.round(bitmap.width * scale));
  const height = Math.max(1, Math.round(bitmap.height * scale));

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;

  const ctx = canvas.getContext("2d");
  if (!ctx) {
    bitmap.close();
    throw new Error("Canvas 2D context is unavailable in this browser.");
  }

  ctx.drawImage(bitmap, 0, 0, width, height);
  bitmap.close();

  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (b) => (b ? resolve(b) : reject(new Error("Image compression failed."))),
      "image/jpeg",
      quality
    );
  });

  const dataUrl = canvas.toDataURL("image/jpeg", quality);
  return { dataUrl, blob, width, height };
}