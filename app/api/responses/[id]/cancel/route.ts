import { cancelTask, toErrorCode } from "@/lib/agent";

/** The Stop button. */
export async function POST(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[\w-]{1,100}$/.test(id)) return Response.json({ error: "badRequest" }, { status: 400 });
  try {
    await cancelTask(id);
    return Response.json({});
  } catch (error) {
    return Response.json({ error: toErrorCode(error) }, { status: 502 });
  }
}
