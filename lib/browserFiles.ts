// Browser-only file helpers.
import { MAX_UPLOAD_BYTES } from "./media";

const MAX_SIDE = 2048;

/** Shrinks a large photo so it uploads quickly. Small photos are sent untouched. */
export async function shrinkPhoto(file: File): Promise<File> {
  const image = await createImageBitmap(file);
  const scale = Math.min(1, MAX_SIDE / Math.max(image.width, image.height));
  if (scale === 1 && file.size <= MAX_UPLOAD_BYTES) return file;

  const canvas = document.createElement("canvas");
  canvas.width = Math.round(image.width * scale);
  canvas.height = Math.round(image.height * scale);
  canvas.getContext("2d")!.drawImage(image, 0, 0, canvas.width, canvas.height);
  const blob = await new Promise<Blob | null>((done) => canvas.toBlob(done, "image/jpeg", 0.9));
  if (!blob) throw new Error("Could not shrink the photo");
  return new File([blob], "photo.jpg", { type: "image/jpeg" });
}

/** Saves a picture or video to the device. */
export async function download(url: string) {
  try {
    const blob = await (await fetch(url)).blob();
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = `artisan-ad.${blob.type.split("/")[1]?.split("+")[0] ?? "jpg"}`;
    link.click();
    URL.revokeObjectURL(link.href);
  } catch {
    window.open(url, "_blank", "noopener"); // if the file's host blocks reading it
  }
}
