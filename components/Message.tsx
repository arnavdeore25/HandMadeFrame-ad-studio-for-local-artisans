import type { Strings } from "@/lib/i18n";
import type { Turn } from "./useChat";

interface Props {
  turn: Turn;
  t: Strings;
  onRetry?: () => void; // only the latest message can be retried
}

export function Message({ turn, t, onRetry }: Props) {
  const { request, reply, error } = turn;
  const problem = error ?? (reply?.state === "failed" ? "failed" : undefined);
  const working = !problem && (!reply || reply.state === "working");

  return (
    <>
      <p className="bubble mine bg-amber-100">{request.text}</p>
      <div className="bubble border-stone-200 bg-white">
        {reply?.text && <p className="reply">{reply.text}</p>}
        {reply?.questions.map((question) => <p key={question}>{question}</p>)}
        {reply?.state === "waiting" && <p className="text-stone-500">{t.answerHint}</p>}
        {reply?.images.map((url) => (
          // Generated files live on fal's servers, so next/image is not used.
          // eslint-disable-next-line @next/next/no-img-element
          <img
            key={url}
            className="result"
            src={url}
            alt={t.resultImage}
            // The page grows when the picture arrives, so scroll again.
            onLoad={(event) => event.currentTarget.scrollIntoView({ block: "nearest" })}
          />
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
