import type { Attachment } from "@/lib/types";

interface Props extends Attachment {
  alt: string;
  className?: string;
  onLoad?: (element: HTMLElement) => void;
  onError?: () => void;
}

/** A picture or a video player. Files come from fal or a pasted link, so next/image is not used. */
export function Media({ kind, url, alt, className = "result", onLoad, onError }: Props) {
  if (kind === "video") {
    return <video className={className} src={url} controls playsInline aria-label={alt} onError={onError} />;
  }
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      className={className}
      src={url}
      alt={alt}
      onLoad={(event) => onLoad?.(event.currentTarget)}
      onError={onError}
    />
  );
}
