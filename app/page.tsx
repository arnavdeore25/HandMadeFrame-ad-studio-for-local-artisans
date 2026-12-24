import { cookies } from "next/headers";
import { Chat } from "@/components/Chat";
import { isPracticeMode } from "@/lib/agent";

// Read the settings when the page is requested, not when the app is built.
export const dynamic = "force-dynamic";

export default async function Home() {
  const code = process.env.APP_ACCESS_CODE;
  const locked = Boolean(code) && (await cookies()).get("access")?.value !== code;
  return <Chat practice={isPracticeMode()} locked={locked} />;
}
