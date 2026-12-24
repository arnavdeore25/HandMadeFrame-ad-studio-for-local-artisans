import { useState } from "react";
import type { AgentAnswer, AgentInputRequest, AgentQuestion } from "@fal-ai/client"; // types only
import type { Strings } from "@/lib/i18n";

interface Props {
  input: AgentInputRequest;
  t: Strings;
  onAnswer: (inputRequestId: string, answer: AgentAnswer) => void;
}

const OPTION = "choice border-stone-300 bg-white aria-pressed:border-amber-700 aria-pressed:bg-amber-100";

/** The agent's question as large buttons, or its "shall I go ahead?". */
export function QuestionCard({ input, t, onAnswer }: Props) {
  const [picked, setPicked] = useState<Record<string, string[]>>({});
  const [typed, setTyped] = useState<Record<string, string>>({});

  if (input.kind === "approval") {
    const decide = (decision: "approve" | "reject") =>
      onAnswer(input.id, { kind: "approval", decision });
    return (
      <div className="question">
        <p>{t.confirmTitle}</p>
        <p className="text-stone-600">{input.prompt}</p>
        {input.accepted_answers.includes("approve") && (
          <button className="choice border-amber-700 bg-amber-700 text-white" onClick={() => decide("approve")}>
            {t.yes}
          </button>
        )}
        {input.accepted_answers.includes("reject") && (
          <button className={OPTION} onClick={() => decide("reject")}>
            {t.no}
          </button>
        )}
      </div>
    );
  }

  function toggle(question: AgentQuestion, option: string) {
    const current = picked[question.id] ?? [];
    const next = current.includes(option)
      ? current.filter((id) => id !== option)
      : question.multiple
        ? [...current, option]
        : [option];
    setPicked({ ...picked, [question.id]: next });
  }

  const answers = input.questions.map((question) => ({
    question_id: question.id,
    selected_option_ids: picked[question.id] ?? [],
    text: typed[question.id]?.trim() || undefined,
  }));
  // Every question needs a choice or some typed words.
  const complete = answers.every((a) => a.selected_option_ids.length || a.text);

  return (
    <div className="question">
      {input.questions.map((question) => (
        <fieldset key={question.id}>
          <legend>{question.text}</legend>
          {question.options.map((option) => (
            <button
              key={option.id}
              className={OPTION}
              aria-pressed={picked[question.id]?.includes(option.id) ?? false}
              onClick={() => toggle(question, option.id)}
            >
              {option.label}
              {option.description && <small className="text-stone-500">{option.description}</small>}
            </button>
          ))}
          {question.allow_text && (
            <input
              className="border-stone-300 bg-white"
              maxLength={2000}
              placeholder={t.ownWords}
              aria-label={t.ownWords}
              value={typed[question.id] ?? ""}
              onChange={(event) => setTyped({ ...typed, [question.id]: event.target.value })}
            />
          )}
        </fieldset>
      ))}
      <button
        className="choice bg-amber-700 text-white border-amber-700 disabled:bg-stone-300 disabled:border-stone-300"
        disabled={!complete}
        onClick={() => onAnswer(input.id, { kind: "answers", answers })}
      >
        {t.sendAnswer}
      </button>
    </div>
  );
}
