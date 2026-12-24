"use client";
// The photo or video waiting to be sent with the next message.
import { useRef, useState } from "react";
import { shrinkPhoto } from "@/lib/browserFiles";
import { attachmentFromLink, kindOf, MAX_PHOTO_BYTES, MAX_UPLOAD_BYTES } from "@/lib/media";
import type { Attachment, ErrorCode } from "@/lib/types";

export function useAttachment() {
  const [attachment, setAttachment] = useState<Attachment>();
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<ErrorCode>();
  const latest = useRef(0); // ignores an upload that was replaced or removed

  function reset(next?: Attachment, problem?: ErrorCode) {
    latest.current += 1;
    setAttachment(next);
    setError(problem);
    setUploading(false);
  }

  async function addFile(file: File) {
    const kind = kindOf(file.type);
    if (!kind) return reset(undefined, "fileType");
    const limit = kind === "image" ? MAX_PHOTO_BYTES : MAX_UPLOAD_BYTES;
    if (file.size > limit) return reset(undefined, "fileTooBig");

    reset();
    setUploading(true);
    const current = latest.current;
    let result: { url?: string; error?: ErrorCode };
    try {
      const form = new FormData();
      form.set("file", kind === "image" ? await shrinkPhoto(file) : file);
      result = await (await fetch("/api/upload", {
        method: "POST",
        body: form,
        signal: AbortSignal.timeout(120_000),
      })).json();
    } catch {
      result = { error: "uploadFailed" };
    }
    if (current !== latest.current) return;
    if (result.url) reset({ kind, url: result.url });
    else reset(undefined, result.error ?? "uploadFailed");
  }

  /** Returns false if the text is not a link, so it can be typed as usual. */
  function addLink(text: string) {
    if (!/^https?:\/\/\S+$/i.test(text.trim())) return false;
    const next = attachmentFromLink(text.trim());
    reset(next, next ? undefined : "link");
    return next !== undefined;
  }

  return {
    attachment,
    uploading,
    error,
    addFile,
    addLink,
    clear: () => reset(),
    fail: (problem: ErrorCode) => reset(undefined, problem),
  };
}
