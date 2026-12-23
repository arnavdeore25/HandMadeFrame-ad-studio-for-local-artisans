// Prints a short readable error instead of a long stack trace.
import { AgentRequestError } from "@fal-ai/client";

process.on("uncaughtException", (error) => {
  if (error instanceof AgentRequestError) {
    console.error(`Error from fal (${error.status ?? "no status"}): ${error.message}`);
    if (error.message.includes("locked")) {
      console.error("Your fal account is locked. Add credit in the fal billing dashboard, then retry.");
    } else if (error.status === 401 || error.status === 403) {
      console.error("Check that FAL_KEY is correct, has the AGENT preset and has access.");
    }
    if (error.responseId) console.error(`Response ID: ${error.responseId}`);
  } else {
    console.error(`Error: ${error.message}`);
  }
  // Setting exitCode (not calling process.exit) lets open connections close cleanly.
  process.exitCode = 1;
});
