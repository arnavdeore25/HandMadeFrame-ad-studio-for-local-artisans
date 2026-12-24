import type { FormEvent } from "react";
import type { Strings } from "@/lib/i18n";
import { AddFile } from "./AddFile";
import { Media } from "./Media";
import type { useAttachment } from "./useAttachment";

interface Props {
  t: Strings;
  text: string;
  setText: (text: string) => void;
  files: ReturnType<typeof useAttachment>;
  busy: boolean;
  waiting: boolean; // the agent has asked something
  onSubmit: () => void;
}

export function Composer({ t, text, setText, files, busy, waiting, onSubmit }: Props) {
  const { attachment, uploading, error } = files;

  function submit(event: FormEvent) {
    event.preventDefault();
    onSubmit();
  }

  return (
    <form className="composer bg-amber-50" onSubmit={submit}>
      {uploading && <p className="text-stone-500" role="status">{t.uploading}</p>}
      {error && <p className="text-red-700" role="alert">{t.errors[error]}</p>}
      {attachment && (
        <div className="preview">
          <Media
            {...attachment}
            alt={t.yourFile}
            className="thumb"
            onError={() => files.fail("link")}
          />
          <button type="button" className="border-stone-300 bg-white" onClick={files.clear}>
            {t.remove}
          </button>
        </div>
      )}
      <div className="row">
        <AddFile label={t.addPhotoShort} className="border-stone-300 bg-white" onFile={files.addFile} />
        <input
          className="message border-stone-300 bg-white"
          value={text}
          maxLength={2000}
          placeholder={waiting ? t.answerAbove : t.inputPlaceholder}
          aria-label={t.inputPlaceholder}
          onChange={(event) => setText(event.target.value)}
          onPaste={(event) => {
            // A pasted picture or video link becomes an attachment.
            if (files.addLink(event.clipboardData.getData("text"))) event.preventDefault();
          }}
        />
        <button
          className="send bg-amber-700 text-white disabled:bg-stone-300"
          disabled={busy || uploading || !text.trim()}
        >
          {t.send}
        </button>
      </div>
    </form>
  );
}
