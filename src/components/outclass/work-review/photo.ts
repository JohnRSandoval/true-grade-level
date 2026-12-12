export type Crop = { top: number; right: number; bottom: number; left: number };
export const fullFrame: Crop = { top: 0, right: 0, bottom: 0, left: 0 };
export const acceptedImages = "image/jpeg,image/png,image/webp,image/heic,image/heif,image/avif";

function readImage(url: string) {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error("Couldn’t open that photo. Try a JPG, PNG or WebP."));
    image.src = url;
  });
}

async function render(url: string, crop: Crop, rotate: boolean) {
  const image = await readImage(url);
  const { naturalWidth: width, naturalHeight: height } = image;
  const x = Math.round(width * crop.left / 100);
  const y = Math.round(height * crop.top / 100);
  const w = width - x - Math.round(width * crop.right / 100);
  const h = height - y - Math.round(height * crop.bottom / 100);
  const scale = Math.min(1, 1600 / Math.max(w, h));
  const targetW = Math.round(w * scale);
  const targetH = Math.round(h * scale);
  if (Math.min(targetW, targetH) < 48) throw new Error("The image is too small or narrow. Choose a larger area for your work.");
  const canvas = document.createElement("canvas");
  canvas.width = rotate ? targetH : targetW;
  canvas.height = rotate ? targetW : targetH;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Couldn’t prepare the photo. Try another browser.");
  ctx.fillStyle = "white";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  if (rotate) {
    ctx.translate(canvas.width, 0);
    ctx.rotate(Math.PI / 2);
  }
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(image, x, y, w, h, 0, 0, targetW, targetH);

  // Re-encode only the visible pixels. Neither the file name nor EXIF leaves the device.
  const prefix = "data:image/jpeg;base64,";
  for (const quality of [0.93, 0.84, 0.72, 0.58]) {
    const url = canvas.toDataURL("image/jpeg", quality);
    if (url.startsWith(prefix) && (url.length - prefix.length) * 0.75 <= 2_000_000) return url;
  }
  throw new Error("Couldn’t shrink this image enough. Try a closer photo.");
}

export async function preparePhoto(file: File) {
  if (!acceptedImages.split(",").includes(file.type)) throw new Error("Choose a photo, such as a JPG, PNG or WebP.");
  if (file.size > 20 * 1024 * 1024) throw new Error("Choose a photo smaller than 20 MB.");
  const url = URL.createObjectURL(file);
  try {
    return await render(url, fullFrame, false);
  } finally {
    URL.revokeObjectURL(url);
  }
}

export const rotatePhoto = (photo: string) => render(photo, fullFrame, true);
export const cropPhoto = (photo: string, crop: Crop) => render(photo, crop, false);
