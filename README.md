# Artisan Ad Studio

A chat app that helps local artisans turn a phone photo of their work into a well-presented picture, in English, Hindi, Kannada or Marathi. Built on the fal Agent SDK.

## Version 1
- Chat with streamed replies, and clickable examples to start
- Attach a photo or short video, or paste a direct link to one
- Agent questions as large buttons, with free text
- Your photo shown beside each new picture
- Progress card, Stop button and downloads
- Past chats: new, list, reopen
- Four languages
- Plain-language errors, retry, and recovery after a refresh
- Rate limit, upload limit and an optional login

Video is built but switched off (`VIDEO_ENABLED` in `lib/media.ts`), because the fal key for this assignment has no video models. It has only been tried with the fake agent.

## Version 2 (in priority order)
1. **Voice input:** speak instead of typing.
2. **More languages:** more artisans can use it in their own words.
3. **Model selection:** choose between quality, speed and cost.
4. **One-click brand styles:** every product photo looks like it belongs to the same shop.
5. **Login with server-side history:** keep your work when you change phones.
6. **Batch variants and platform sizes:** one photo, ready for every place you post.
7. **Audio:** videos with sound.

## Status
**One full photo edit has worked in the app on the real fal Agent**, including a refresh mid-task and a download. Real questions, follow-up changes, error cases and the four languages are still untested there. The screens were tested with a built-in fake agent ("practice mode"). Open items are in [ISSUES.md](ISSUES.md).

## Setup
You need Node.js 22.22 or later.

```bash
npm install
cp .env.example .env.local   # then fill it in
npm run dev                  # http://localhost:3000
```

| Variable | Needed | What it is |
|---|---|---|
| `FAL_KEY` | For real use | fal key with the AGENT permission preset. Server only |
| `PRACTICE_MODE` | No | `true` uses the fake agent: no key or credit needed. Local use only |
| `APP_LOGIN_ID`, `APP_PASSWORD` | No | A login for visitors. Set both on any public link |

## Using the real agent
1. Add credit to your fal account.
2. `npm run setup-skill` saves [agent-instructions.md](agent-instructions.md) to your account. Run it again after editing that file.
3. `npm run phase1` should print a reply, with `artisan-ad-studio` under "Skills loaded".
4. `npm run phase1 -- languages` checks the four languages.
5. `npm run phase1 -- edit photo.jpg` checks a photo edit (costs credit).

## Commands
| Command | What it does |
|---|---|
| `npm run dev` | Run locally |
| `npm run build`, `npm start` | Production build and server |
| `npm run typecheck` | Type check |

## Deploying to Vercel
1. Push the repository to GitHub.
2. In Vercel, import it as a new project.
3. Add `FAL_KEY`, `APP_LOGIN_ID` and `APP_PASSWORD` as environment variables. Leave `PRACTICE_MODE` unset.
4. Run `npm run setup-skill` once from your computer, with the same fal account.
5. Deploy, then test on a phone.

Things to know:
- Requests are limited to about 4.5 MB, so video uploads are capped at 4 MB.
- A connection lasts 5 minutes at most. The browser reconnects to the same task.
- The rate limit counts each server instance separately, so it is only a light brake. Your credit balance is the only hard limit.

## Live link
- Address: _not deployed yet_
- Login ID and password: _send them privately, not in this file_

## Where things are
| Path | Contents |
|---|---|
| `app/` | Page, styles and API routes |
| `components/` | Screens. `useChat.ts` holds the chat logic |
| `lib/` | fal calls (`agent.ts`), fake agent, history, limits |
| `locales/` | All on-screen text. See [TRANSLATIONS.md](TRANSLATIONS.md) |
| `proxy.ts` | Login check |
| `scripts/` | Skill setup and command-line tests |
