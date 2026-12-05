/**
 * Upscale + soft contrast stretch so thin thermal/phone receipt text
 * has enough pixels for on-device LSTM OCR.
 */
export async function preprocessImageForOcr(file: Blob): Promise<Blob> {
  if (typeof createImageBitmap !== "function" || typeof document === "undefined") {
    return file;
  }

  const bitmap = await createImageBitmap(file);
  const maxDim = Math.max(bitmap.width, bitmap.height);
  const target = maxDim < 1400 ? 1800 : Math.min(maxDim, 2200);
  const scale = target / maxDim;
  const width = Math.max(1, Math.round(bitmap.width * scale));
  const height = Math.max(1, Math.round(bitmap.height * scale));

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d", { willReadFrequently: true });

  if (!context) {
    bitmap.close();
    return file;
  }

  context.fillStyle = "#ffffff";
  context.fillRect(0, 0, width, height);
  context.imageSmoothingEnabled = true;
  context.imageSmoothingQuality = "high";
  context.drawImage(bitmap, 0, 0, width, height);
  bitmap.close();

  const image = context.getImageData(0, 0, width, height);
  const data = image.data;
  const gray = new Float32Array(width * height);

  let sum = 0;
  for (let index = 0, pixel = 0; index < data.length; index += 4, pixel += 1) {
    const value = data[index] * 0.299 + data[index + 1] * 0.587 + data[index + 2] * 0.114;
    gray[pixel] = value;
    sum += value;
  }

  const mean = sum / gray.length;
  // Soft threshold around mean keeps faded print readable without crushing Arabic glyphs.
  const low = mean - 28;
  const high = mean + 28;

  for (let index = 0, pixel = 0; index < data.length; index += 4, pixel += 1) {
    const value = gray[pixel];
    let next: number;
    if (value <= low) {
      next = 0;
    } else if (value >= high) {
      next = 255;
    } else {
      next = Math.round(((value - low) / (high - low)) * 255);
    }
    data[index] = next;
    data[index + 1] = next;
    data[index + 2] = next;
  }

  context.putImageData(image, 0, 0);

  const blob = await new Promise<Blob | null>((resolve) => {
    canvas.toBlob((value) => resolve(value), "image/png");
  });

  return blob ?? file;
}
