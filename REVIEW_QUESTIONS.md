# Likely review questions

**How is the fal key kept secret?**
Only `lib/fal.ts` reads it, and only server code imports that file. The browser talks to our `/api` routes.

**Why one request to start a task and another to watch it?**
The first returns the task ID at once, so the browser can save it. Watching can then be repeated safely.

**How do you avoid charging twice?**
The browser creates a key and saves it with the message before sending. A retry sends the same key and body, which fal treats as the same task. A new key is made only when a task has failed or never started and the user presses retry. Not yet confirmed against real billing.

**What happens on refresh?**
The chat is in localStorage. `resume` in `useChat.ts` reopens the stream for an unfinished task, or repeats the start with the same key.

**What happens if the stream drops?**
The browser's `EventSource` reconnects by itself. After 4 failures in a row we show an error with retry.

**Why do you replace the reply instead of adding to it?**
The SDK sends a full snapshot each time, not just the new words.

**How does the agent get its instructions?**
The SDK has no system prompt field. `scripts/setup-skill.ts` saves a skill, and each request turns it on by name.

**How do languages work?**
Screen text comes from `locales/`. Each file is typed like the English one, so a missing line fails the type check. Each message also carries "Reply in ...".

**Why is the SDK pinned to an alpha version?**
The agent code was not in the newer releases I checked (1.11.0-alpha.6 and 1.11.0).

**How do you keep the product unchanged?**
The instructions ask for an edit of the uploaded photo, and the screen shows both side by side. Neither guarantees it.

**What limits spending?**
One task at a time, one image per request on the cheapest allowed models, a per-visitor rate limit, upload limits and a login. The rate limit is weak: it is in memory.

**How are uploads handled?**
The browser shrinks large photos, `/api/upload` checks type and size again, then stores the file on fal. 4 MB is the cap, to fit hosting limits.

**Why localStorage and no database?**
It was enough for history and recovery, with no login. The cost: history stays in one browser.

**What is practice mode, and what does it not prove?**
A fake agent returning the same data shape as the real one. It proves the screens and recovery logic, not the fal connection.

**What is the biggest risk?**
The edit can change small details of the product, and real questions and languages are barely tested. The editing model is set by instructions only.

**How does the login work?**
`proxy.ts` blocks every `/api` route without the right cookie. `/api/login` sets it after checking the ID and password, and limits guesses. The cookie holds a hash, not the password.

**What would you do next?**
Test against real fal, then voice input, and a shared store for the rate limit.
