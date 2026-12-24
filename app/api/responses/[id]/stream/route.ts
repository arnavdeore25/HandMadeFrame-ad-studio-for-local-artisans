import { streamTask, toErrorCode } from "@/lib/agent";

// The longest Vercel's free plan allows. The browser reconnects if a task takes longer.
export const maxDuration = 300;

/** Sends live updates for one task to the browser (server-sent events). */
export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[\w-]{1,100}$/.test(id)) return new Response(null, { status: 400 });

  const encoder = new TextEncoder();
  const body = new ReadableStream({
    async start(controller) {
      const send = (message: string) => controller.enqueue(encoder.encode(message));
      try {
        for await (const snapshot of streamTask(id, request.signal)) {
          send(`data: ${JSON.stringify(snapshot)}\n\n`);
        }
      } catch (error) {
        // If the browser left, there is nobody to tell.
        if (!request.signal.aborted) send(`event: failure\ndata: ${toErrorCode(error)}\n\n`);
      }
      if (!request.signal.aborted) controller.close();
    },
  });

  return new Response(body, {
    headers: { "Content-Type": "text/event-stream", "Cache-Control": "no-cache, no-transform" },
  });
}
