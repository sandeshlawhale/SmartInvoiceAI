const MAX_FILE_BYTES = 10 * 1024 * 1024;

/**
 * Reads an image file as a data URL, scaled down to the given size. Keeps
 * saved designs and PDFs small; the invoice shows logos only a few cm wide.
 */
export async function readImage(file: File, maxWidth: number, maxHeight: number): Promise<string> {
  if (file.size > MAX_FILE_BYTES) throw new Error("Choose an image smaller than 10 MB.");

  const url = URL.createObjectURL(file);
  try {
    const image = new Image();
    image.src = url;
    try {
      await image.decode();
    } catch {
      throw new Error("This file can't be read as an image. Choose a PNG or JPG.");
    }
    // Some SVG files have no size of their own
    const width = image.naturalWidth || maxWidth;
    const height = image.naturalHeight || maxHeight;
    const scale = Math.min(1, maxWidth / width, maxHeight / height);

    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(width * scale));
    canvas.height = Math.max(1, Math.round(height * scale));
    const context = canvas.getContext("2d");
    if (!context) throw new Error("This browser can't prepare the image.");
    context.imageSmoothingQuality = "high";
    context.drawImage(image, 0, 0, canvas.width, canvas.height);
    // WebP keeps transparency; browsers without it fall back to PNG
    return canvas.toDataURL("image/webp", 0.92);
  } finally {
    URL.revokeObjectURL(url);
  }
}
