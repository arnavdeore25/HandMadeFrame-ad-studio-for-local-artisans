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

## Phase 2: chat and first image

| What happened | Cause | Fix or status |
|---|---|---|
| The real reply and image path has not been run successfully | The fal account is locked | **Open.** Only practice mode showed a reply and picture. In real mode, the locked-account message appeared correctly. Test again after adding credit. |
| The chat did not scroll to new messages | No scrolling code | Fixed. Checked in the browser at phone width. |
| If the agent asks a question, it cannot be answered directly | Question cards are Phase 4 | Temporary: the question shows as text and the user sends the request again with the detail. |
| A refresh keeps only the unfinished message, not earlier ones | History is Phase 5 | Open, planned. |
| The browser tab icon returns 404 | No icon file yet | Fixed in Phase 6 (`app/icon.svg`). |
| Hindi, Kannada and Marathi wording is unchecked | Drafted by Claude, not reviewed by a speaker | Open. Files are in `locales/`. |
| No per-IP rate limit yet | Planned for Phase 5 | Open. Do not put the app on a public link before then. |

## Phase 3: photos and editing

| What happened | Cause | Fix or status |
|---|---|---|
| Real upload and photo editing have not succeeded | fal replied: User is locked, exhausted balance | **Open.** Tested in practice mode only. Add credit and test again. This also confirms the cause of the Phase 1 lock. |
| The locked account showed "could not sign in" for uploads | Upload errors give the reason in the reply body, not the message | Fixed and re-checked in real mode. |
| Downloading a real result is untested | No real result yet. The browser can only save a file from another site if that site allows it | Open. If blocked, the file opens in a new tab instead. |
| A pasted link's size is not checked | Checking would mean our server fetching any address a visitor pastes | Accepted for Version 1. |
| Upload checks trust the file type the browser reports | File contents are not inspected | Accepted for Version 1. Size is limited on the server. |
| Links without a file ending are refused | The type is read from the ending | Accepted, per the plan (direct links only). |
| An example can be sent before a photo is added | Examples only fill the message box | Open. The agent should ask for the photo; check this with the real agent. |

## Phase 4: questions and video

| What happened | Cause | Fix or status |
|---|---|---|
| It is unclear how a real video cost approval reaches the app | fal documents approvals in `pending_inputs` (handled) and also a separate `runs` method for generation costs, without saying which one video uses | **Open, check first once there is credit.** If a video hangs with no question shown, the app needs the `runs` method too. |
| Questions, approvals, progress and Stop are untested with fal | The account is locked | **Open.** Tested with the practice agent, which only imitates the documented shapes. |
| fal may not report progress counts | The field is optional | The card shows elapsed time, and a moving bar when there is no count. |
| The wording inside a real approval may not be in the chosen language | fal writes that text | Open. A translated question is shown above it. |
| A new message while the agent waits for an answer is not documented | fal does not say what happens | The message box cannot send until the question is answered or stopped. |
| Stop was close to the answer button and the typing hint was cut off | Narrow question card | Fixed with spacing and a fixed card width. |

## Phase 5: history and failures

| What happened | Cause | Fix or status |
|---|---|---|
| Recovery, timeouts and repeat-safe retries are untested with fal | The account is locked | **Open.** Tested with the practice agent and simulated network failures. Confirm on a real task that a retry is not charged twice. |
| The rate limit is weak | It is kept in memory: it resets on restart, and each server instance counts alone | Accepted for Version 1. The credit balance is the only hard limit. |
| The visitor's address can be faked on some hosts | It is read from the `x-forwarded-for` header | Open. Check this on the chosen host during deployment. |
| All visitors share one fal account | No login in Version 1 | Accepted. Set `APP_ACCESS_CODE` on a public link. |
| Chats stay in one browser, up to 30 | History is stored in localStorage | Accepted for Version 1. |
| Only one task can run at a time, so chats cannot be switched during one | Keeps a second paid task from starting | Accepted. Stop or finish the task first. |
| A new picture's buttons can sit under the message box until scrolled | The page scrolls to the picture, not to its buttons | Fixed in Phase 6. |

## Phase 6: finish

| What happened | Cause | Fix or status |
|---|---|---|
| A new picture's buttons were still partly hidden after the first fix | The text box was taller than the buttons, making the bottom bar thicker | Fixed. Checked at 320, 390 and 1280 px wide. |
| The app is not deployed | Deployment needs the owner's accounts and approval | Deployed to Vercel. Login and API protection checked from outside; a signed-in run is still to be tested. |
| The demo script has not been rehearsed with the real agent | The account is locked | Open. |
| `AGENTS.md` appeared and was committed | `next dev` generates it | Harmless. Kept. It can be deleted, but `next dev` will write it again. |

## After Phase 6: GoStudio key rules

| What happened | Cause | Fix or status |
|---|---|---|
| The issued key allows six image models and no video, with limited credit | GoStudio's rules | Instructions now name the cheapest choices and forbid video. The per-visitor limit is 10 messages in 10 minutes. |
| The image editing model cannot be pinned in code | The SDK's task list has no image editing task | **Open.** Set by instructions only, which the agent may not follow. Check the fal usage page after the first edit. |
| Pinning the image creation model is untested | No real run yet | **Open.** If requests fail with 403, generation settings are not available to this key: remove the override in `lib/agent.ts`. |
| It is unknown whether the issued key can use the fal Agent at all | A key limited to certain models may lack agent access | **Open.** Test with one text request first. |
| First real run with the issued key succeeded | - | The key can use the fal Agent, the skill loaded and a text reply came back. No image was requested. |
| Skill setup reported "Updated", not "Created" | A skill with the same name was already on this fal account | Open. If the account is shared and this setup was not run before, another person's skill may have been replaced. |
| First real photo edit succeeded | - | One image from `google/nano-banana-2.1/edit`, the intended model, costing $0.048. Run from the command line, not yet through the app. |
| The edit was close but not identical to the product | Generative editing redraws the item | **Open.** Shell pattern and carved lines held. The eye changed, the clay looks glossier, and the far legs and underside differ. The side-by-side view matters; do not promise an exact copy. |
| Downloading real results was untested | - | fal's file host allows browser downloads (checked the response header). Not yet clicked in the app. |
| First real run through the app succeeded | - | Upload, one request, a refresh mid-task, result beside the original and download all worked. One upload and one create request; one image, $0.046. |
| The reply says the picture "will appear above", but it appears below | The agent does not know the screen layout | Open. Fix in `agent-instructions.md`. |
| "Make it a video" still shows, but the issued key has no video models | The key rules arrived after the feature was built | Open. Hide the button. |

## Login and fixes before submission

| What happened | Cause | Fix or status |
|---|---|---|
| GoStudio asked for a login ID and password | Only an access code existed | Replaced with a login (`APP_LOGIN_ID`, `APP_PASSWORD`). |
| "Make it a video" showed with no video models | Key rules | Hidden by `VIDEO_ENABLED = false`. The video code is kept. |
| The reply said the picture was "above" | The agent cannot see the screen | Instruction added. Not yet checked with a new real reply. |
| The issued key ran out of credit | fal replied: exhausted balance, minutes after a successful run. This project's two images cost about $0.09 by fal's figures | **Open.** Ask GoStudio for a top-up. |
| The updated instructions were not saved to fal | The account is locked | **Open.** Run `npm run setup-skill` once credit is back. |
| The sign-in screen had no way to change the language (found on the live site) | The language button was only in the chat header | Added the button to the sign-in screen. |
| The key works again | GoStudio recharged the fal account | Resolved. `npm run setup-skill` succeeded, so the latest instructions are saved. This closes the two rows about the lock. |
