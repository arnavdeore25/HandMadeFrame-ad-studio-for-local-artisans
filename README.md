# Artisan Ad Studio

**Turn a phone photo of handmade work into a picture ready to post. No design skills and no prompt writing needed.**

Built for potters, weavers, candle and jewellery makers, painters and woodworkers. They know their craft, but usually have only a photo taken at home or at a stall. The app is a chat, in English, हिन्दी, ಕನ್ನಡ or मराठी, powered by the fal Agent SDK.

## Try it
**Live app:** https://hand-made-frame-ad-studio-for-local.vercel.app
The login ID and password are sent by email.

1. Choose a language, then sign in.
2. Tap **Add a photo of your work**.
3. Tap an example, such as "Make this photo look good for Instagram", and press **Send**.
4. Answer any question by tapping.
5. Compare your photo with the new picture, and download it.

Each new picture uses fal credit (about $0.05 per edit in testing).

## Version 1
- Chat with streamed replies, and clickable examples to start
- Photo upload, or a pasted direct link to a picture
- The agent's questions shown as large buttons, with free text
- Your photo beside each new picture, to check the item is unchanged
- Follow-up changes in the same chat
- Progress card, Stop button and download
- Past chats: new, list, reopen
- Four languages
- Plain-language errors, retry, and recovery after a refresh
- Login, rate limit and upload limits

**Video:** built but switched off (`VIDEO_ENABLED` in `lib/media.ts`), because the fal key for this assignment has no video models. It has only been tried with a fake agent. Short videos can still be attached, but the image models cannot edit them.

## Version 2 (in priority order)
1. **Voice input:** speak instead of typing.
2. **More languages:** more artisans can use it in their own words.
3. **Model selection:** choose between quality, speed and cost.
4. **One-click brand styles:** every product photo looks like it belongs to the same shop.
5. **Accounts with server-side history:** keep your work when you change phones.
6. **Batch variants and platform sizes:** one photo, ready for every place you post.
7. **Audio:** videos with sound.

## Architecture
```mermaid
flowchart LR
  B["Browser<br/>chat screens + saved chats"] -->|"/api routes"| S["Next.js server<br/>holds FAL_KEY"]
  S -->|"fal Agent SDK"| A["fal Agent<br/>+ our instructions skill"]
  A --> M["Image models"]
  S -->|"upload"| F["fal storage"]
```

One request, from photo to picture:
```mermaid
sequenceDiagram
  participant B as Browser
  participant S as Server
  participant F as fal
  B->>S: POST /api/upload (photo)
  S->>F: store it
  S-->>B: photo address
  Note over B: save the message and a repeat-safe key
  B->>S: POST /api/responses
  S->>F: start the task
  S-->>B: task ID (saved at once)
  B->>S: GET /api/responses/ID/stream
  F-->>S: progress, questions, result
  S-->>B: live updates
```

**Stack:** Next.js (App Router), strict TypeScript, plain CSS with Tailwind for colours only, `@fal-ai/client`. No database: chats are kept in the browser.

## Key decisions
| Decision | Why |
|---|---|
| Start a task and watch it in two separate requests | The task ID is saved before anything can go wrong, so a refresh picks it up again |
| A repeat-safe key is saved before sending | A retry after a bad connection does not start a second paid task |
| Instructions live in a fal **skill** ([agent-instructions.md](agent-instructions.md)) | The SDK has no system prompt field |
| Original and result side by side | Image editing can change small details, so the maker checks before posting |
| The server trims fal's replies to one small shape (`Snapshot`) | The screens stay simple, and a fake agent can stand in for testing |
| `@fal-ai/client` pinned to `1.11.0-alpha.4` | The newer releases checked (`1.11.0-alpha.6`, `1.11.0`) did not include the agent |

## Protecting the fal credit
- The key stays on the server. It is never sent to the browser.
- Every API route except sign-in requires the login.
- One task at a time: Send is disabled while it runs.
- The agent is instructed to make one image per request on low-cost allowed models.
- 10 messages and 20 uploads per visitor in 10 minutes. This is a light brake, as the count is kept in memory on each server instance.

## What has been tested
| Area | Status |
|---|---|
| Photo edit on the real fal Agent | Worked in the app, including a refresh mid-task and a download |
| Login and language choice on the live site | Checked |
| Questions, history, errors, Stop, retry | Checked with the fake agent only |
| Follow-up changes and the four languages on real fal | Not yet tested |
| Hindi, Kannada and Marathi wording | Not yet checked by speakers ([list](TRANSLATIONS.md)) |

**Known limit:** in a real edit of a clay turtle, the shell pattern and carving held, but the eye and surface shine changed. The product is not guaranteed to stay identical.

Every problem met while building, with its cause and fix, is in [ISSUES.md](ISSUES.md).

## Run it yourself
You need Node.js 22.22 or later.

```bash
npm install
cp .env.example .env.local   # then fill it in
npm run setup-skill          # saves the instructions to your fal account
npm run dev                  # http://localhost:3000
```

| Variable | Needed | What it is |
|---|---|---|
| `FAL_KEY` | For real use | fal key that can use the Agent. Server only |
| `APP_LOGIN_ID`, `APP_PASSWORD` | On a public link | The login for visitors |
| `PRACTICE_MODE` | No | `true` uses the fake agent: no key or credit needed. Local use only |

| Command | What it does |
|---|---|
| `npm run setup-skill` | Run again after editing the instructions |
| `npm run phase1` | One text request from the command line |
| `npm run typecheck` | Type check |
| `npm run build`, `npm start` | Production build and server |

**Deploying:** import the repository into Vercel, add `FAL_KEY`, `APP_LOGIN_ID` and `APP_PASSWORD`, and deploy. Vercel limits requests to about 4.5 MB (so video uploads are capped at 4 MB) and connections to 5 minutes, after which the browser reconnects to the same task.

## Project layout
| Path | Contents |
|---|---|
| `app/` | Page, styles and API routes (`login`, `upload`, `responses`) |
| `components/` | Screens. `useChat.ts` holds the chat logic |
| `lib/agent.ts` | All calls to the fal Agent |
| `lib/` (other files) | Fake agent, history, rate limit, login, media rules |
| `locales/` | All on-screen text, one file per language |
| `proxy.ts` | Login check for the API |
| `scripts/` | Skill setup and command-line test |

## More
- [WRITEUP.md](WRITEUP.md): user problems, choices and what was left out
- [DEMO_SCRIPT.md](DEMO_SCRIPT.md): the demo walkthrough
- [REVIEW_QUESTIONS.md](REVIEW_QUESTIONS.md): questions about the code, with answers
