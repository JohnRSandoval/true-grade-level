import { jpegPrefix, maxLessonImageChars, maxLessonPhotos, maxPhotoBytes } from "@/lib/outclass/work-review/contract";

export type PhotoPage = { image: string; original: string };
export const asPage = (image: string): PhotoPage => ({ image, original: image });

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

const maxImageChars = jpegPrefix.length + Math.floor(maxPhotoBytes / 3) * 4;

async function render(url: string, crop: Crop, rotate: boolean, limit = maxImageChars) {
  const image = await readImage(url);
  const { naturalWidth: width, naturalHeight: height } = image;
  const x = Math.round(width * crop.left / 100);
  const y = Math.round(height * crop.top / 100);
  const w = width - x - Math.round(width * crop.right / 100);
  const h = height - y - Math.round(height * crop.bottom / 100);
  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Couldn’t prepare the photo. Try another browser.");

  try {
    // Keep text as large as possible. Very detailed photos in a full batch
    // may also need a smaller canvas to stay below the request limit.
    for (const edge of [1600, 1280, 1024, 800]) {
      const scale = Math.min(1, edge / Math.max(w, h));
      const targetW = Math.round(w * scale);
      const targetH = Math.round(h * scale);
      if (Math.min(targetW, targetH) < 48) throw new Error("The image is too small or narrow. Choose a larger area for your work.");
      canvas.width = rotate ? targetH : targetW;
      canvas.height = rotate ? targetW : targetH;
      ctx.fillStyle = "white";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      if (rotate) {
        ctx.translate(canvas.width, 0);
        ctx.rotate(Math.PI / 2);
      }
      ctx.imageSmoothingQuality = "high";
      ctx.drawImage(image, x, y, w, h, 0, 0, targetW, targetH);
      // Export visible pixels only. File names and EXIF stay on the device.
      for (const quality of [0.93, 0.84, 0.72, 0.58]) {
        const encoded = canvas.toDataURL("image/jpeg", quality);
        if (encoded.startsWith(jpegPrefix) && encoded.length <= limit) return encoded;
      }
    }
    throw new Error("Couldn’t fit all the photos. Try closer crops or fewer pages.");
  } finally {
    canvas.width = canvas.height = 0;
  }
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

export async function preparePages(files: readonly File[]) {
  if (files.length > maxLessonPhotos) throw new Error("Choose up to " + maxLessonPhotos + " photos at a time.");
  // Decode phone photos one at a time to limit peak memory.
  const images: string[] = [];
  for (const file of files) images.push(await preparePhoto(file));
  return images;
}

export async function compressPages(images: readonly string[]) {
  if (!images.length || images.length > maxLessonPhotos || images.some(image => !image.startsWith(jpegPrefix + "/9j/"))) {
    throw new Error("Choose up to " + maxLessonPhotos + " clear photos.");
  }
  const result = images.slice();
  if (images.every(image => image.length <= maxImageChars) &&
    images.reduce((sum, image) => sum + image.length, 0) <= maxLessonImageChars) return result;

  // Account for smaller pages first, leaving more room for detailed pages.
  // Preserve both the original order and images already within their share.
  const order = images.map((_, i) => i).sort((a, b) => images[a].length - images[b].length);
  let available = maxLessonImageChars;
  for (const [position, index] of order.entries()) {
    const budget = Math.min(maxImageChars, Math.floor(available / (images.length - position)));
    if (images[index].length > budget) result[index] = await render(images[index], fullFrame, false, budget);
    available -= result[index].length;
  }
  return result;
}
