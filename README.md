# Search All (Project Pal)

**Place Where Ideas Meet Innovation**  
Created by Leeroy Bansal

Search All is an electronics learning and project-building web app. It helps makers identify parts, learn circuit basics, and create build plans for common microcontroller boards. The app is designed to keep lessons and saved personal work available offline, while AI-powered tasks use an internet connection.

## What the app includes

### Find parts and projects
- Scan parts with a live camera or upload up to 10 photos; parts can also be entered manually.
- Photo recognition can miss or misidentify an item. Check the detected parts before using a suggestion.
- Browse seven illustrated starter projects, or request AI-generated project suggestions based on the parts and board selected.

### Build a personal project
- Describe an idea, name it, list parts, or upload up to 10 reference pictures. Picture-only ideas are supported.
- New AI build plans require internet. Ideas are saved locally and queued when offline; completed plans are cached so they can be reopened offline.
- Personal workspace projects and the photo-based Build Journal are saved in this browser, not shared publicly or synced between devices.

### Learn and reference electronics
- Fourteen built-in lessons cover beginner fundamentals and expert topics. Lesson text and quizzes are bundled with the app and work offline.
- Lessons include quizzes and links to hands-on starter projects. Wording can be set to easy, medium, or hard; the app also simplifies guidance for children under 12.
- The offline board guide covers Arduino, ESP32, Raspberry Pi, STM32, and saved custom-board details. It includes pin cautions, component notes, resistor color bands, and an LED-resistor estimate.
- Board-specific limits vary. Confirm the manufacturer’s pinout and ratings before wiring; AI-generated code and instructions are suggestions, not a guarantee of a working circuit.

### Get help and share work
- Pal can answer wiring and code questions in the main build flow. AI assistance and debugging require internet.
- The language picker has 120 options for generated instructions and explanations. The interface is mostly English; code and technical pin names remain in standard English.
- The personal Build Journal stores photos and descriptions on this device. The separate Community Blog is online and text-only: published posts are public, while profiles and drafts are private to their owner. Sign-in is required to write or manage community posts.

### Weather and safety
- A live background scene can reflect available local weather and time of day. It does not recolor every interface surface.
- Project requests pass server-side safety checks. Unsafe requests may be refused with a safer alternative; this is not a substitute for checking electrical ratings and safe construction practices.

## Offline and online boundaries

**Available offline:** bundled lessons, board references, local workspace ideas, Build Journal posts, and previously saved project plans. The installed PWA also caches the app shell and static assets.

**Needs internet:** photo recognition, new AI plans, Pal, live weather, and the community feed. An own-idea request created offline can be submitted after connectivity returns. Lesson completion can sync to an account when signed in and online.

## Technology

- Frontend: React 18, Vite, TypeScript, Tailwind CSS, and shadcn/ui.
- Cloud services: authentication, database, and edge functions for component analysis, project guidance, assistant chat, and weather.
- Static electronics and lesson reference content lives in `src/data/` separately from its presentation, so it can be reused offline.
- PWA setup and service-worker registration live in `src/pwa/`.

## Local development

```sh
npm install
npm run dev
npm run build
```

Cloud-dependent features also require the project environment and deployed edge functions. See [HANDOVER.md](HANDOVER.md) for the application map, hosting setup, and known limitations. Never commit private keys or `.env` values.