import { Chat } from "@/components/Chat";
import { isPracticeMode } from "@/lib/agent";

// Read PRACTICE_MODE when the page is requested, not when the app is built.
export const dynamic = "force-dynamic";

export default function Home() {
  return <Chat practice={isPracticeMode()} />;
}
