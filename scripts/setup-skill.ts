// Saves agent-instructions.md to your fal account as a skill.
// Run once after adding FAL_KEY, and again whenever the instructions change.
import "./report-errors";
import { readFile } from "node:fs/promises";
import { getFalClient, SKILL_NAME } from "../lib/fal";

const { agent } = getFalClient();

const content = {
  name: SKILL_NAME,
  description:
    "Always use for this app: how to help artisans present their handmade products in images and videos.",
  body: await readFile(new URL("../agent-instructions.md", import.meta.url), "utf8"),
};

// Update the skill if it already exists, so re-running never creates a copy.
const skills = await agent.skills.list();
const existing = skills.find((s) => s.origin === "user" && s.name === SKILL_NAME);
const { skill } = existing
  ? await agent.skills.save(existing.id, content)
  : await agent.skills.create(content);

console.log(`${existing ? "Updated" : "Created"} skill "${skill.name}" (${skill.id}).`);

const saved = await agent.skills.retrieve(skill.id);
if (saved.disabled) {
  console.warn("Warning: this skill is switched off in your fal account. Turn it on there.");
}
