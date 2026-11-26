# Search All (Project Pal): handover

Offline-first PWA for electronics learners. Vite, React 18, TypeScript, Tailwind, shadcn/ui, Supabase (auth, Postgres, edge functions).

## Run it
    npm install
    npm run dev        # development
    npm run build      # production build in dist/
    npx eslint .       # lint
    npx tsc --noEmit -p tsconfig.app.json

## Where things are
- `src/pages`: Index (main flow), Auth, Community, CommunityPost, WritePost, MyProfile, NotFound
- `src/components/CameraScanner.tsx`: scan parts, up to 10 photos
- `src/components/MyWorkspace.tsx`: "build your own idea", up to 10 pictures
- `src/lib/photoParts.ts`: shared photo compression, scanning and merging
- `src/lib/invokeFunction.ts`: every backend call goes through this
- `src/components/home/SectionNav.tsx` and `WelcomePage.tsx`: home page grouping
- `src/lib/blog.ts`, `src/components/blog`: community blog with private profiles
- `supabase/functions`: `analyze-components`, `assistant-chat`, `get-weather`
- `supabase/migrations`: database setup (run in order, they are safe to repeat)

## Backend you must provide on a new host
- A Supabase project: run `supabase/migrations/*`, then set `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY`, `VITE_SUPABASE_PROJECT_ID` in `.env`.
- Edge function secrets: `LOVABLE_API_KEY` (AI gateway; replace the fetch in `analyze-components` and `assistant-chat` with another provider's API if you leave Lovable) and `OPENWEATHERMAP_API_KEY`.
- Deploy the functions after any change in `supabase/functions`.
- Phone sign-in needs an SMS provider configured in Supabase.

## Known gaps
- Blog has no report or moderation button and no images in posts.
- Dependency audit lists react-router and zod; both need a major upgrade.
