# AI Lens

AI photographer for the web. Upload an image or start from a prompt, pick professional photography options, and get exactly two polished outputs per generation. Subject identity is strictly preserved: same face, body, skin, and product. Only lighting, lens feel, depth, grade, polish, background mood, and composition change.

## Run locally

Requirements: [Bun](https://bun.sh) v1.1+ installed.

```bash
bun install
bun run dev
```

The app runs at http://localhost:4200 (API at /api, web at /). The port is fixed in `__ports.cjs`.

All configuration lives in the root `.env` file (included in this archive): Turso database, Tigris S3 storage, AI gateway, and the Better Auth secret. Nothing else to set up — the database is remote and already seeded.

Admin accounts: test2@gmail.com and admin@ailens.io (password Admin1234!). Admin control room at /admin.

## Pushing to GitHub

```bash
git init
git add .
git commit -m "AI Lens"
git remote add origin <your-repo-url>
git push -u origin main
```

Note: `.gitignore` excludes `.env`, so your API keys will NOT be committed or pushed. That is intentional. Keep a copy of `.env` locally, and on your hosting provider set the same variables as environment variables (see `.env.template` for the list). If you ever do commit `.env`, rotate the keys.

To host: any platform that runs Bun works. Build with `bun run build`, serve with `bun run start` (pm2) or `bun run dev` for a quick check.

## Features

- Email and password auth (Better Auth)
- Guest mode: try the full app without an account. Creating an account later keeps all guest work (projects, generations, uploads are migrated on sign-up)
- Credits: every account includes 10 credits, each shoot costs 2 (1 per output image), so 5 shoots total. Balance shows in the nav and the generate button
- Studio with a bottom composer: upload or prompt, option chips open scroll-snap carousels for preset, lens, lighting, aperture, ratio, size, retouch, and reference
- First-run guided tour with spotlight steps, restartable from the empty state
- Enhance: one click rewrites your prompt into a detailed professional direction and suggests settings. A lime dot marks any chip with a different suggested pick, and the picker shows a Suggested badge on the exact card. Nothing is auto-applied and it costs no credits
- Curated reference library featuring one consistent model across 12 styles (Portrait, Studio, Fashion, Cinematic)
- 16 seeded style presets plus lens, lighting, aperture feel, retouch strength, aspect ratio, and output size controls
- Optional reference image from a curated library or your own uploads
- Two outputs per generation, each scored by an AI quality check
- Redo any take with the same settings, or use Redo with changes to describe what to change (wardrobe, background, mood, anything) while everything else stays locked to the original shot
- Every camera option (lens, lighting, aperture, retouch) is translated into explicit photographic language and enforced as a hard requirement in the image prompt, so a 24mm wide stays wide and an 85mm stays tight
- Any setting can be set to Auto: with an uploaded photo, Auto preserves that aspect of the source exactly (no relighting, no skin tone shifts, no unrequested mood changes); from a text prompt, Auto is the photographer's choice of the best professional value
- Prompt Package: every selected option is converted into its exact technical prompt line and shown arranged in the Package panel (open it from the Package chip). Lines are sent as-is by default; click any line to edit it inline, edited lines show a Custom badge with a one-click reset, and changing a setting rewrites its line and flashes the new one above the composer. Pressing Generate plays a short compiling animation showing the package being turned into the final brief
- Framing stays faithful to the source: wider lenses and ratios extend the original environment exactly instead of inventing scenery, and tight lenses re-render the subject at full micro-detail from the source
- Before and after compare slider on every take that has a source image, and session history thumbnails open the same slider against their original
- Each take shows its specs as chips (lens, aperture, lighting), a quality score pill, and a "What changed" list describing the visible changes the AI made
- AI gateway calls retry automatically on transient upstream errors (no more Bad Gateway toasts)
- Shoots run in the background and the studio polls for results, so slow generations can never be killed by connection timeouts
- Admin control room at /admin (admins only): user totals and usage stats, searchable user table, grant or remove bonus credits per user, promote or demote admins. The Admin nav link appears only for admin accounts
- Watermark "AI. LENS" bottom-right on every output, white at 55 percent opacity
- Downloads as PNG, JPG, or WebP
- Private storage: all images live in S3 and are served through short-lived signed URLs
- Projects, library with search and filters, settings with password change and account deletion

## Stack

Bun monorepo (Turborepo). Web package serves both the React 19 frontend (Vite, Tailwind 4, Wouter, TanStack Query) and the Hono API (oRPC) on one port. Drizzle ORM on Turso (SQLite). Sharp for watermarking and format conversion.

## Setup

```bash
bun install
cd packages/web && bun run db:push && cd ../..
bun run dev
```

The web app runs on the port fixed in `__ports.cjs` (4200).

Seed presets and reference library (once):

```bash
cd packages/web
bun --env-file=../../.env src/api/database/seed.ts
```

## Environment variables

All env vars live in the single root `.env` file.

| Variable | Purpose |
| --- | --- |
| `DATABASE_URL`, `DATABASE_AUTH_TOKEN` | Turso database |
| `S3_ENDPOINT`, `S3_ACCESS_KEY_ID`, `S3_SECRET_ACCESS_KEY`, `S3_BUCKET`, `S3_REGION` | Tigris S3 storage. Missing values surface as "Storage is not configured" |
| `AI_GATEWAY_BASE_URL`, `AI_GATEWAY_API_KEY` | Runable AI Gateway. Missing values surface as "AI Gateway is not configured" |
| `BETTER_AUTH_SECRET` | Auth session signing |
| `WEBSITE_URL` | Public base URL for auth callbacks |

### Model overrides (optional)

Each pipeline stage has a default model that can be overridden by env:

| Variable | Stage | Default |
| --- | --- | --- |
| `AI_VISION_MODEL` | Image analysis | `google/gemini-3-flash` |
| `AI_TEXT_MODEL` | Brief composition | `anthropic/claude-sonnet-4.6` |
| `AI_IMAGE_MODEL` | Image generation | `google/gemini-3-pro-image` |
| `AI_QUALITY_MODEL` | Output quality check | `google/gemini-3-flash` |

## Generation pipeline

1. Analyze the source image (subject, materials, lighting) with the vision model
2. Compose a subject-locked generation brief with the text model
3. Generate two variations in parallel with the image model
4. Watermark each output and store both clean and watermarked versions privately
5. Score each output against the brief with the quality model

A full generation takes roughly 60 to 90 seconds.

## API

oRPC procedures under `/api/rpc/*` (projects, uploads, ai, library, references, settings, presets, assets). Plain HTTP: `GET /api/download/:assetId?format=png|jpg|webp` (auth-checked). Auth endpoints under `/api/auth/*`.
