import { useEffect, useState } from "react";
import type { Strings } from "@/lib/i18n";
import type { Snapshot } from "@/lib/types";

interface Props {
  t: Strings;
  progress: Snapshot["progress"];
  onStop?: () => void;
}

export function ProgressCard({ t, progress, onStop }: Props) {
  const [seconds, setSeconds] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => clearInterval(timer);
  }, []);

  return (
    <div className="progress bg-amber-100" role="status">
      <p>
        {t.working} {Math.floor(seconds / 60)}:{String(seconds % 60).padStart(2, "0")}
      </p>
      {/* Without a count from fal, the bar just shows that work is going on. */}
      <progress value={progress?.done} max={progress?.total} />
      <p className="text-stone-600">{seconds < 300 ? t.slow : t.takingLong}</p>
      {onStop && (
        <button className="border-stone-300 bg-white" onClick={onStop}>
          {t.stop}
        </button>
      )}
    </div>
  );
}
