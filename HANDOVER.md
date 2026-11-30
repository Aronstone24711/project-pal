# Search All (Project Pal): handover

Offline-first electronics learning and project-planning PWA. The client uses Vite, React 18, TypeScript, Tailwind, and shadcn/ui. Lovable Cloud supplies authentication, database access, and edge functions.

## Run it

```sh
npm install
npm run dev
npm run build
npx eslint .
npx tsc --noEmit -p tsconfig.app.json
```

## Product scope

- Part input: live camera, manual entry, or up to 10 photos; image analysis is online and can be imperfect.
- Project discovery: seven pictured starter projects plus online AI suggestions and instructions.
- Personal workspace: ideas with text or up to 10 pictures; saved in browser storage, queued while offline, and generated when connectivity returns.
- Learning: 14 static lessons (beginner and expert tracks), quiz progress, and hands-on project links. Lesson content is bundled for offline use.
- Board guide: Arduino, ESP32, Raspberry Pi, STM32, and saved custom-board notes; includes resistor guidance and a calculator.
- Build Journal: personal photo-and-description entries stored locally in the browser.
- Community Blog: online text-only public posts, with private drafts and owner-only profiles. Sign-in is required to write or manage posts.
- Other tools: Pal assistant, project debugging, optional breadboard view, 120 selectable response languages, PWA caching, and a weather-responsive background.

## Where things are

- `src/pages/Index.tsx`: main build flow and home page.
- `src/components/CameraScanner.tsx` and `src/lib/photoParts.ts`: photo/manual input, image compression, four-way scan concurrency, and duplicate merging.
- `src/components/MyWorkspace.tsx` and `src/hooks/useCustomProjects.ts`: personal idea workspace and local queue.
- `src/data/lessons.ts`, `src/data/boardKnowledge.ts`, and `src/data/starterProjects.ts`: offline static content.
- `src/components/lessons/`, `src/components/BoardKnowledge.tsx`, and `src/components/instructions/`: lesson, board reference, and instruction presentation.
- `src/hooks/useInstructionCache.ts`: saved instruction cache.
- `src/components/BuildJournal.tsx` and `src/hooks/useBuildJournal.ts`: local photo journal.
- `src/components/home/SectionNav.tsx` and `src/components/WelcomePage.tsx`: grouped home sections and jump navigation.
- `src/lib/blog.ts`, `src/components/blog/`, and `src/pages/Community.tsx`: community posting, feed, and private profile workflows.
- `src/lib/invokeFunction.ts`: bounded client calls to edge functions.
- `src/pwa/register-sw.ts`: service worker registration and offline asset behavior.
- `supabase/functions/`: `analyze-components`, `assistant-chat`, and `get-weather`.
- `supabase/migrations/`: database changes; apply in order when setting up a new backend.

## Offline and online behavior

Lessons, board reference data, local ideas, Build Journal posts, and previously generated plans are available offline. New AI/photo-analysis requests, live weather, and community features need internet. Own-idea requests can wait for connectivity and retry. Lesson progress is kept locally and can sync to a signed-in account when online. Personal workspace projects and Build Journal entries do not sync across devices.

## Hosting setup

- A Lovable Cloud or compatible Supabase project is needed for auth, the community database, and edge functions. Apply the migrations in order.
- Configure the client’s public environment values (`VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY`, and `VITE_SUPABASE_PROJECT_ID`) in the hosting environment.
- Configure the required server-side AI gateway and weather credentials in the hosting provider’s secret store. Do not expose private credentials in browser code.
- Deploy the edge functions after changing files under `supabase/functions/`.
- Phone sign-in also requires an SMS provider configured for the backend.

## Known limitations

- AI-generated wiring, code, and component recognition can be wrong. Check the board’s official pinout and ratings, and test/compile code before connecting power.
- Community posts are text-only; reporting and moderation tools are not implemented.
- Workspace projects and Build Journal entries are stored in the current browser and are not cross-device synced. Lesson progress can sync when signed in and online.
- Most interface labels are English even when generated project explanations use another selected language.
- The weather background is available when weather data is available; the whole interface is not recolored by weather.
- `react-router-dom` and `zod` remain on older major versions; a major upgrade needs a dedicated compatibility pass.