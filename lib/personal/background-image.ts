export const backgroundLimits = { maxSide: 2560, maxBytes: 2 * 1024 * 1024 } as const;

/** Size that fits the longest side within the limit, keeping the proportion. */
export function fittedSize(width: number, height: number, maxSide: number = backgroundLimits.maxSide) {
  const scale = Math.min(1, maxSide / Math.max(width, height));
  return { width: Math.max(1, Math.round(width * scale)), height: Math.max(1, Math.round(height * scale)) };
}

/**
 * Reads any image the browser can decode (gallery photos included), reduces it and re-encodes it as JPEG
 * within the upload limit. Throws when the file cannot be decoded or does not fit.
 */
export async function prepareBackgroundImage(file: Blob) {
  const bitmap = await createImageBitmap(file);
  const { width, height } = fittedSize(bitmap.width, bitmap.height);
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("canvas-unavailable");
  context.fillStyle = "#000000";
  context.fillRect(0, 0, width, height);
  context.drawImage(bitmap, 0, 0, width, height);
  bitmap.close();
  for (const quality of [0.86, 0.76, 0.66, 0.56]) {
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", quality));
    if (blob && blob.size <= backgroundLimits.maxBytes) return blob;
  }
  throw new Error("image-too-large");
}
