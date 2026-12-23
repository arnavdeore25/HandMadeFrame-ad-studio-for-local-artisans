# Issue log

## Planning

| What happened | Cause | Fix or status |
|---|---|---|
| The agent request has no system prompt field | Not part of the SDK (`AgentRequest` type, version 1.11.0-alpha.4) | Instructions are saved as a fal skill and switched on with each request. How closely the agent follows it is **not yet tested**. |
| The newest SDK releases do not include the agent | No agent code found in 1.11.0-alpha.6 or 1.11.0 | Pinned `@fal-ai/client` to exactly 1.11.0-alpha.4, the version the quickstart uses. |
| fal's spending cap is not a hard limit | It only asks for confirmation above a threshold | Open. The app will add a per-IP rate limit and a single running task at a time. |
| Closing a stream does not stop the task | The SDK only stops watching; fal keeps working and charging | Planned for Phases 2 and 5: reconnect by response ID, never resubmit blindly. |
| One fal page lists key presets without AGENT | The docs disagree with each other | Open. Check the fal dashboard when creating the key. |

## Phase 1: setup and proof

| What happened | Cause | Fix or status |
|---|---|---|
| With a real key, fal returned `403: Account is locked` for skill setup and a plain request | Most likely the zero credit balance: fal's Model APIs FAQ says a low balance locks the account | **Open.** Add credit and retry. If it stays locked, contact fal support. The script now says to check billing instead of the key. |
| No agent reply has been received yet | The account is locked | **Open.** Skill creation, the replies, the 4-language test and the image edit are all untested. |
| The language test could not run before the UI | Same as above | **Open.** PROJECT.md wants this report before the UI. Run it as soon as a key exists. |
| A rejected key printed a long stack trace and then crashed Node on Windows | The scripts did not catch errors | Fixed in `scripts/report-errors.ts`. Checked with a fake key. |
| The first build edited `tsconfig.json` | Next.js adds its own required settings | Kept the change. |
| npm warned that the `esbuild` install script is not yet approved | npm's install-script approval check | No action: the scripts that use it (through `tsx`) run. |
