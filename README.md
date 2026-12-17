# AI Task Manager

A mobile app for managing tasks. You can add them by hand, or paste free-form text and let an LLM turn it into tasks that you review and edit before saving.

Built with Expo, TypeScript, Supabase and OpenAI.

**Demo video:** [Drive link](https://drive.google.com/file/d/1ecHb97mWakRX8fXVjz3e7Zc6p3x6c2K2/view?usp=sharing)

## Features

- Email sign-up and sign-in. You stay signed in after closing the app.
- Create, edit, complete, delete and filter tasks. Each has a title, description, status, priority and optional deadline.
- AI extraction: paste text, review the drafts, edit or remove them, then save them all at once.
- Loading, empty and error states on every screen, with Retry where it helps.

## Architecture

![Architecture](/architecture.svg)

| Part | Where | What it does |
|---|---|---|
| Screens | `src/app` | One file per screen (Expo Router) |
| State | `src/context`, `src/hooks` | Session, task list |
| Services | `src/services` | The only code that reads or writes tasks or calls the AI function |
| Shared rules | `supabase/functions/_shared` | Zod schemas used by both the app and the function |
| AI function | `supabase/functions/extract-tasks` | Calls OpenAI and validates the answer |
| Database | `supabase/migrations` | Table, constraints, grants and security policies |

## Run it

You need Node 22.18 or newer, a free Supabase project, an OpenAI API key with credit, and Expo Go on your phone or tablet.

1. Install the dependencies:

   ```bash
   npm install
   ```

2. Connect your Supabase project and create the database. The project ref is in the dashboard URL.

   ```bash
   npx supabase login
   npx supabase link --project-ref YOUR_PROJECT_REF
   npx supabase db push --remote
   ```

   `--remote` matters: without it, the command targets a local database.

3. Store the OpenAI key on the server and deploy the function:

   ```bash
   npx supabase secrets set OPENAI_API_KEY=your_key
   npx supabase functions deploy extract-tasks
   ```

   The model is `gpt-6-luna`. To use another one, set an `OPENAI_MODEL` secret.

4. In the Supabase dashboard, go to Authentication > Sign In / Providers > Email and turn off **Confirm email**. This lets you sign up without an inbox. Leave it on in production.

5. Copy `.env.example` to `.env` and fill in your project URL and publishable key.

6. Start the app and scan the QR code:

   ```bash
   npx expo start
   ```

On a physical iPhone or iPad, Expo Go must be signed in to the same Expo account as your computer (`npx expo login`). If the device can't reach your computer, try `npx expo start --tunnel`.

## Tests

```bash
npm run typecheck
npm test                 # dates, form validation, AI response handling
npx supabase db start    # needs Docker
npm run test:db          # checks that users can't reach each other's tasks
```

## Security

- **Row Level Security** limits every read and write to the signed-in user's own rows. Signed-out users have no access.
- **Column permissions** stop the app from setting `user_id`. The database fills it in from the login token.
- **The OpenAI key** exists only as a Supabase secret. The app never sees it.
- **The AI function** accepts signed-in users only, and limits the input to 4,000 characters. It logs the reason for a failure, never the user's text.
- **Pasted text is treated as data.** It is sent separately from the instructions, the model has no tools, and nothing is saved until the user approves it.

## AI extraction and errors

The model must answer in a strict JSON schema. The function then validates the answer with Zod, and the app validates it again. An impossible date such as `2026-02-30` is rejected.

| Problem | Code | Status |
|---|---|---|
| Empty or too long text, invalid date | `invalid_input` | 400 |
| Not signed in | set by Supabase | 401 |
| The model declines | `ai_refused` | 422 |
| Broken, cut-off or invalid answer | `invalid_ai_response` | 502 |
| OpenAI is down, rate limited or rejects the key | `ai_unavailable` | 502 |
| No answer in 30 seconds | `ai_timeout` | 504 |

The user's text and edits stay on screen after any of these.

## Decisions

- **Deadlines are calendar days, not timestamps.** They are never converted through UTC, so they can't shift by a day.
- **The app sends its local date,** so "tomorrow" means the user's tomorrow.
- **The prompt includes a two-week calendar.** Looking up "Friday" is more reliable for a model than calculating it.
- **Save all is one insert,** so either every task is saved or none are.
- **No state library.** React hooks and one context are enough at this size.

## Known limits

- There is no per-user limit on AI requests.
- The session is stored unencrypted on the device.
- If the app is reopened offline after the login token expires (about an hour), it shows the sign-in screen. It signs back in by itself once online.
- If the connection drops while saving, the tasks may have been saved even though the app shows an error.
