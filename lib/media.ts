// What may be attached. Used by both the browser and the server.
import type { Attachment } from "./types";

// Off because the issued fal key has no video models.
export const VIDEO_ENABLED: boolean = false;

export const IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"];
export const VIDEO_TYPES = ["video/mp4", "video/webm", "video/quicktime"];
export const ACCEPT = [...IMAGE_TYPES, ...VIDEO_TYPES].join(",");

// Hosting allows about 4.5 MB per request, so uploads stay under that.
export const MAX_UPLOAD_BYTES = 4 * 1024 * 1024;
// Photos larger than the upload limit are shrunk first, up to this size.
export const MAX_PHOTO_BYTES = 20 * 1024 * 1024;

export const kindOf = (mimeType: string): Attachment["kind"] | undefined =>
  IMAGE_TYPES.includes(mimeType) ? "image" : VIDEO_TYPES.includes(mimeType) ? "video" : undefined;

/** Accepts only a secure link that points straight at a picture or video file. */
export function attachmentFromLink(link: string): Attachment | undefined {
  let url: URL;
  try {
    url = new URL(link);
  } catch {
    return undefined;
  }
  if (url.protocol !== "https:") return undefined;
  if (/\.(jpe?g|png|webp)$/i.test(url.pathname)) return { kind: "image", url: url.href };
  if (/\.(mp4|webm|mov)$/i.test(url.pathname)) return { kind: "video", url: url.href };
  return undefined;
}
