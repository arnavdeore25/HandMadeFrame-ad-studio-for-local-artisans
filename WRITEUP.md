# Artisan Ad Studio: write-up

**Version 1:** chat with streaming, photo/video/link attachments, tappable questions, before-and-after view, "Make it a video", progress and Stop, downloads, past chats, four languages, error recovery, spend protection.

**Version 2, in order:** voice input, more languages, model selection, saved brand styles, login and server history, batch variants and sizes, audio.

## User and problem
Local artisans (potters, weavers, candle and jewellery makers, painters, woodworkers) know their craft, but not photography, lighting or how to instruct an AI. They usually have a phone photo taken at home or at a stall, and want it to look professional without the product looking different from the real thing.

## Features and why
| Feature | Why |
|---|---|
| Clickable examples and a large photo button | A first-time user can start without knowing what to type |
| The agent decides lighting and style, and asks by outcome ("Where will you post this?") | No jargon to learn |
| Original beside result | The buyer must receive what the picture shows |
| Confirmation before video, Stop button | Video costs more and takes longer |
| Task saved before it is sent, repeat-safe key | A refresh or bad network should not charge twice |
| Four languages, each shown in its own script | People describe their work best in their own words |

## What I left out, and why
- **Login and database:** browser storage is enough to show the journey.
- **Large video uploads:** would need direct-to-storage upload; capped at 4 MB.
- **Web page links:** only direct picture or video links, so our server never fetches arbitrary addresses.
- **Strong rate limiting:** needs a shared store; an access code and the credit balance cover a demo.

## Trade-offs and limits
- The SDK has no system prompt, so instructions are a fal skill. How closely the agent follows it is untested.
- Without credit, the app was built and tested against a fake agent. The real connection, language quality and video approval are unproven.
- Keeping the product unchanged relies on instructions and the user's own check. It is not guaranteed.

## What I learned
- _[Fill in: something about the user or product]_
- _[Fill in: something technical]_
- _[Fill in: what you would do differently]_
