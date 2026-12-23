// Phase 1 proof: talk to the agent once and print what comes back.
//   npm run phase1                        one plain request
//   npm run phase1 -- languages           the same mixed request in 4 languages
//   npm run phase1 -- edit <photo-path>   upload a photo and edit it (costs credit)
import "./report-errors";
import { readFile } from "node:fs/promises";
import { basename, extname } from "node:path";
import type { AgentInputContent, AgentResponseView } from "@fal-ai/client";
import { getFalClient, SKILL_NAME } from "../lib/fal";

const client = getFalClient();

async function ask(content: AgentInputContent[]) {
  const response = await client.agent.run(
    { input: [{ role: "user", content }], fal: { skills: [SKILL_NAME], on_ambiguity: "ask" } },
    {
      timeoutMs: 5 * 60 * 1000,
      // Printed as soon as fal accepts the work, so a timeout never loses track of it.
      onAccepted: (accepted) => console.log(`Accepted: ${accepted.id}`),
    },
  );
  print(response);
}

function print(response: AgentResponseView) {
  console.log(`Status: ${response.status} (${response.fal.phase})`);
  console.log(`Skills loaded: ${response.fal.activated_skills?.join(", ") || "not reported"}`);
  if (response.output_text) console.log(`Reply: ${response.output_text}`);
  for (const request of response.pending_inputs) {
    console.log(`Waiting for you: ${request.prompt}`);
    if (request.kind !== "clarification") continue;
    for (const question of request.questions) {
      console.log(`  ${question.text} [${question.options.map((o) => o.label).join(" | ")}]`);
    }
  }
  for (const artifact of response.artifacts) {
    for (const file of artifact.files ?? []) console.log(`File: ${file.url}`);
  }
  if (response.error) console.log(`Error: ${response.error.code}: ${response.error.message}`);
}

const MIME_TYPES: Record<string, string> = {
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".webp": "image/webp",
};

const [mode, photoPath] = process.argv.slice(2);

if (mode === "languages") {
  for (const language of ["English", "Hindi", "Kannada", "Marathi"]) {
    console.log(`\n=== ${language} ===`);
    await ask([
      { type: "input_text", text: `Reply in ${language}.` },
      { type: "input_text", text: "background thoda festive karo. Do not create anything yet." },
    ]);
  }
} else if (mode === "edit") {
  const type = photoPath ? MIME_TYPES[extname(photoPath).toLowerCase()] : undefined;
  if (!photoPath || !type) throw new Error("Give a .jpg, .png or .webp photo path.");
  const file = new File([await readFile(photoPath)], basename(photoPath), { type });
  const url = await client.storage.upload(file);
  console.log(`Uploaded: ${url}`);
  await ask([
    { type: "input_text", text: "Reply in English. Make this photo look good for Instagram." },
    { type: "input_image", image_url: url },
  ]);
} else {
  await ask([{ type: "input_text", text: "Reply in English. In one sentence, how can you help me?" }]);
}
