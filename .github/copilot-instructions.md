# Copilot Instructions for Video Cloner

Trust these instructions as the primary source of truth for working on this codebase. Only perform broad searches if information here is incomplete or encountered errors.

## Project Overview
- **Repository**: `video-cloner` (brand name: **Emulaince**)
- **Description**: An AI-powered platform for video content strategy, script generation, and social media analytics. It focuses on discovering trending channels, analyzing viral content patterns, and automating the content creation workflow.
- **Tech Stack**: 
  - **Framework**: Next.js 16 (App Router)
  - **Runtime**: Node.js (>=20.0.0)
  - **Database & Auth**: Supabase
  - **Queue/Workers**: Bull + Redis (ioredis)
  - **AI Integration**: Google Generative AI (Gemini), OpenAI, Perplexity, LangChain
  - **Styling**: Tailwind CSS 4, Material UI (MUI), Framer Motion
  - **Payments**: Stripe
  - **State Management**: Zustand, Dexie (IndexedDB)

## High-Level Project Layout
- `/app`: Next.js pages and API routes (App Router).
  - `/api`: Backend logic for auth, video processing, webhooks, and AI tools.
- `/components`: UI components, organized by feature (ai, auth, channels, script, ui, etc.).
- `/lib`: Core business logic, engine implementations, and service clients.
  - `ai-agent.js`, `script-pipeline.js`, `analysis-engine.js`: Key AI logic files.
  - `supabase.js`, `db.js`: Database interaction utilities.
- `/workers`: Background worker logic for job queues (e.g., `creatorSync.worker.js`).
- `/worker.js`: Entry point for the standalone background worker process.
- `/public`: Static assets.
- `/utils`: Common utility functions.

## Build and Validation Instructions

### 1. Bootstrap
```bash
npm install
```
Always run `npm install` before building or running the project to ensure dependencies are up to date.

### 2. Build
```bash
npm run build
```
This performs a production build using Next.js standalone output. 
- **Preconditions**: Requires `.env.local` for some build-time configurations (though basic builds may pass without all secrets).
- **Validation**: Ensure the build completes with `Exit code: 0`.

### 3. Development
```bash
npm run dev
```
Starts the Next.js development server on `http://localhost:3000`.

### 4. Background Worker
```bash
npm run worker
```
Starts the Bull queue consumer. 
- **Requirement**: A local Redis instance must be running.
- **Environment**: Specifically uses `--env-file=.env.local`.

### 5. Linting
```bash
npm run lint
```
**Important**: The current codebase has ~140 lint problems (mostly `react-hooks/set-state-in-effect` and `react/no-unescaped-entities`). 
- When adding new code, ensure it adheres to ESLint rules. 
- Avoid conditional hook calls and unescaped characters in JSX.

### 6. Testing
- **Status**: There are currently **no user-defined unit or integration tests** in the repository. 
- **Validation**: Manual validation via API endpoints (e.g., `/api/health`) or UI interaction is recommended.

## Architectural Patterns & Development Tips

### AI Integration
- AI logic is centralized in `lib/ai/` and `lib/ai-agent.js`. 
- Uses multiple providers; check `lib/model-router.js` for selection logic.

### Database & Auth
- DB interactions should go through `lib/supabase.js` or `lib/db.js`.
- Auth is managed via a `session` cookie and JWT, verified in `middleware.js`.

### Jobs & Queues
- Background tasks (like syncing creators) use **Bull**.
- Producer logic is in `lib/queueProducer.js`.
- Consumer logic is in `workers/`.

### Styling & UI
- Mixing Tailwind CSS 4 and MUI. 
- Global styles are in `app/globals.css`.
- Use `framer-motion` for animations.

### Environment Variables
Key variables found in `.env.local`:
- `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`
- `OPENAI_API_KEY`, `GOOGLE_GENERATIVE_AI_API_KEY`, `PERPLEXITY_API_KEY`
- `SERPER_API_KEY` (Used for search discovery)
- `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`
- `REDIS_URL`

## Common Pitfalls to Avoid
1. **Lint Errors**: Do not ignore lint warnings in new code. Specifically, avoid `setState` directly inside a `useEffect` if it can be derived from props or state.
2. **Missing Env Vars**: Most features (AI, Discovery, Billing) require specific API keys. If a feature fails silently, check the logs for missing configuration.
3. **Drafts Integration**: Moving a card to "Scheduled" in the UI automatically creates a calendar event; ensure `lib/calendar.js` is updated if logic changes.
