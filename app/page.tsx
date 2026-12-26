import { cookies } from "next/headers";
import { Chat } from "@/components/Chat";
import { isPracticeMode } from "@/lib/agent";
import { loginRequired, loginToken } from "@/lib/auth";

// Read the settings when the page is requested, not when the app is built.
export const dynamic = "force-dynamic";

export default async function Home() {
  const locked = loginRequired() && (await cookies()).get("login")?.value !== loginToken();
  return <Chat practice={isPracticeMode()} locked={locked} />;
}
