import { isPracticeMode, toErrorCode } from "@/lib/agent";
import { getFalClient } from "@/lib/fal";
import { kindOf, MAX_UPLOAD_BYTES } from "@/lib/media";
import { isRateLimited } from "@/lib/rateLimit";

const reject = (error: string, status: number) => Response.json({ error }, { status });

/** Stores an attached photo or video on fal and returns its address. */
export async function POST(request: Request) {
  if (isRateLimited(request, "upload", 20)) return reject("busy", 429);
  // Refuse oversized requests before reading them (the extra covers form wrapping).
  if (Number(request.headers.get("content-length")) > MAX_UPLOAD_BYTES + 10_000) {
    return reject("fileTooBig", 413);
  }
  const file = (await request.formData().catch(() => null))?.get("file");
  if (!(file instanceof File)) return reject("badRequest", 400);
  if (!kindOf(file.type)) return reject("fileType", 415);
  if (file.size > MAX_UPLOAD_BYTES) return reject("fileTooBig", 413);

  try {
    if (isPracticeMode()) {
      // Nothing leaves this computer: the file is handed back as a data address.
      const data = Buffer.from(await file.arrayBuffer()).toString("base64");
      return Response.json({ url: `data:${file.type};base64,${data}` });
    }
    return Response.json({ url: await getFalClient().storage.upload(file) });
  } catch (error) {
    return reject(toErrorCode(error), 502);
  }
}
