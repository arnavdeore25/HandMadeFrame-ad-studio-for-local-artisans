import { download } from "@/lib/browserFiles";
import type { Strings } from "@/lib/i18n";
import { Media } from "./Media";
import type { Turn } from "./useChat";

interface Props {
  turn: Turn;
  t: Strings;
  onRetry?: () => void; // only the latest message can be retried
}

// The page grows when a picture arrives, so scroll to it again.
const reveal = (element: HTMLElement) => element.scrollIntoView({ block: "nearest" });

export function Message({ turn, t, onRetry }: Props) {
  const { request, reply, error, original } = turn;
  const problem = error ?? (reply?.state === "failed" ? "failed" : undefined);
  const working = !problem && (!reply || reply.state === "working");

  return (
    <>
      <div className="bubble mine bg-amber-100">
        {request.attachment && <Media {...request.attachment} alt={t.yourFile} className="thumb" />}
        <p>{request.text}</p>
      </div>
      <div className="bubble border-stone-200 bg-white">
        {reply?.text && <p className="reply">{reply.text}</p>}
        {reply?.questions.map((question) => <p key={question}>{question}</p>)}
        {reply?.state === "waiting" && <p className="text-stone-500">{t.answerHint}</p>}

        {reply?.images.map((url) => (
          // The original sits beside each result, to check the item is unchanged.
          <div key={url} className={original ? "compare" : undefined}>
            {original && (
              <figure>
                <Media kind="image" url={original} alt={t.yourPhoto} />
                <figcaption className="text-stone-500">{t.yourPhoto}</figcaption>
              </figure>
            )}
            <figure>
              <Media kind="image" url={url} alt={t.resultImage} onLoad={reveal} />
              <figcaption className="text-stone-500">{t.resultImage}</figcaption>
              <button className="border-stone-300 bg-white" onClick={() => void download(url)}>
                {t.download}
              </button>
            </figure>
          </div>
        ))}

        {working && <p className="text-stone-500" role="status">{t.working}</p>}
        {problem && (
          <div role="alert">
            <p className="text-red-700">{t.errors[problem]}</p>
            {onRetry && (
              <button className="choice border-stone-300 bg-white" onClick={onRetry}>
                {t.retry}
              </button>
            )}
          </div>
        )}
      </div>
    </>
  );
}
