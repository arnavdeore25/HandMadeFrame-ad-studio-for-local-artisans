import type { AgentAnswer } from "@fal-ai/client"; // types only
import { download } from "@/lib/browserFiles";
import type { Strings } from "@/lib/i18n";
import { VIDEO_ENABLED } from "@/lib/media";
import type { Result } from "@/lib/types";
import { Media } from "./Media";
import { ProgressCard } from "./ProgressCard";
import { QuestionCard } from "./QuestionCard";
import type { Turn } from "./useChat";

interface Props {
  turn: Turn;
  t: Strings;
  busy: boolean;
  onVideo: (result: Result) => void;
  // Only the latest message can be answered, stopped or retried.
  latest?: {
    answer: (inputRequestId: string, answer: AgentAnswer) => void;
    stop: () => void;
    retry: () => void;
  };
}

// The page grows when a picture arrives, so scroll to it and its buttons.
const reveal = (element: HTMLElement) =>
  element.closest("figure")?.scrollIntoView({ block: "nearest" });

export function Message({ turn, t, busy, onVideo, latest }: Props) {
  const { request, reply, error, original } = turn;
  const problem = error ?? (reply?.state === "failed" || reply?.state === "stuck" ? "failed" : undefined);
  const working = !problem && (!reply || reply.state === "working");

  return (
    <>
      <div className="bubble mine bg-amber-100">
        {request.attachment && <Media {...request.attachment} alt={t.yourFile} className="thumb" />}
        <p>{request.text}</p>
      </div>
      <div className="bubble border-stone-200 bg-white">
        {reply?.text && <p className="reply">{reply.text}</p>}
        {reply?.state === "waiting" && reply.input && latest && !problem && (
          <QuestionCard key={reply.input.id} input={reply.input} t={t} onAnswer={latest.answer} />
        )}
        {reply?.state === "stopped" && <p className="text-stone-600">{t.stopped}</p>}

        {reply?.results.map((result) => {
          const compare = result.kind === "image" && original;
          return (
            // The original sits beside each new picture, to check the item is unchanged.
            <div key={result.id} className={compare ? "compare" : undefined}>
              {compare && (
                <figure>
                  <Media kind="image" url={original} alt={t.yourPhoto} />
                  <figcaption className="text-stone-500">{t.yourPhoto}</figcaption>
                </figure>
              )}
              <figure>
                <Media
                  kind={result.kind}
                  url={result.url}
                  alt={result.kind === "video" ? t.resultVideo : t.resultImage}
                  onLoad={reveal}
                />
                <figcaption className="text-stone-500">
                  {result.kind === "video" ? t.resultVideo : t.resultImage}
                </figcaption>
                <div className="actions">
                  <button className="border-stone-300 bg-white" onClick={() => void download(result.url)}>
                    {t.download}
                  </button>
                  {VIDEO_ENABLED && result.kind === "image" && (
                    <button
                      className="border-amber-700 bg-white text-amber-800 disabled:text-stone-400"
                      disabled={busy}
                      onClick={() => onVideo(result)}
                    >
                      {t.makeVideo}
                    </button>
                  )}
                </div>
              </figure>
            </div>
          );
        })}

        {working && (
          <ProgressCard t={t} progress={reply?.progress} onStop={turn.taskId ? latest?.stop : undefined} />
        )}
        {/* A question can also be abandoned. */}
        {reply?.state === "waiting" && !problem && latest && (
          <button className="border-stone-300 bg-white" onClick={latest.stop}>
            {t.stop}
          </button>
        )}
        {problem && (
          <div role="alert">
            <p className="text-red-700">{t.errors[problem]}</p>
            {latest && (
              <div className="actions">
                <button className="border-stone-300 bg-white" onClick={latest.retry}>
                  {t.retry}
                </button>
                {busy && (
                  <button className="border-stone-300 bg-white" onClick={latest.stop}>
                    {t.stop}
                  </button>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </>
  );
}
