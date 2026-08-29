# AI Lens build

Spec: /home/user/Attachments/pasted-2_q5E6sW.txt (full brief). Web-only, email+password auth, free MVP, 2 outputs per generation, subject-locked professional photo enhancement, watermark "AI. LENS", dark glass UI with #7CFF6B accent, Geist font. No emoji, no em dash in UI.

## Progress
- [x] app_init at /home/user/ai-lens, deps installed (better-auth 1.6.19, aws-sdk s3, ai, dedent, sharp)
- [x] design.md
- [x] auth.ts (email+password, bearer) + auth-schema generated
- [x] database schema + db:push (live on Turso)
- [x] api: middleware (authed, rate limit), lib (s3, watermark), ai (gateway, prompts, providers)
- [x] api routes: projects, uploads, assets, ai(analyze/generate/redo), library, references, settings, presets + download HTTP route + auth handler mounted
- [x] seed ran: 16 presets + 12 curated references
- [x] web: index.html (Geist, title), styles.css theme, lib/auth, lib/options, queries (projects/studio/library/references/settings)
- [x] components: shell, protected-route, before-after
- [x] pages: landing, sign-in, sign-up, dashboard
- [x] pages: studio (3-col), project detail, library, settings
- [x] app.tsx routes (ProtectedRoute, AgentFeedback + RunableBadge preserved)
- [x] AI gateway protocol fixes (fetch shim: request file-part unwrap + response file-part rewrap; system prompts moved to top-level option)
- [x] E2E smoke tests: sign-up, project, presign upload, analyze, generate (2 outputs, watermarked, signed URLs), library, download jpg
- [x] qualityCheck fixed and verified: generation returns qualityScore 98/98
- [x] build passes (chunk-size warnings only)
- [x] README.md
- [x] delivered
- [x] guest mode: Better Auth anonymous plugin (server + client), isAnonymous column pushed, "Try as a guest" on sign-in and sign-up, guest banner in shell, onLinkAccount migrates projects/assets/generations/references/usageLogs to the new account on sign-up

## Decisions
- Models via env with fallbacks: vision=google/gemini-3-flash, text=anthropic/claude-sonnet-4.6, image=google/gemini-3-pro-image (gateway)
- Generation runs synchronously in one oRPC call (2 variations in parallel), staged progress simulated client-side
- Downloads: /api/download/:assetId?format=png|jpg|webp via sharp conversion, auth-checked
- Reference library seeded with curated Unsplash images (safe placeholders)
- Watermark: sharp SVG overlay bottom-right, white 55% opacity, mono caps

## Visual option pickers (2026-08-29)
- Replaced text chips in Studio with visual pickers: thumbnail carousels for Style preset (DB previewImageUrl -> /thumbs/preset-*.webp), Lens, Lighting, Background blur (aperture); aspect ratio carousel with CSS ratio boxes; Retouch + Output size icon card groups.
- 38 thumbnails sliced from 4 generated grid sheets into packages/web/public/thumbs/ (webp, 320px).
- options.ts now exports { value, label, hint, thumb } objects; values unchanged (API contract intact). Suggestion matching updated to .some(o => o.value === ...).
- New component: src/web/components/option-carousel.tsx (scroll-snap row, chevron arrows, edge fades, Suggested badge, staggered card-in animation, auto-scroll to selection). CSS in styles.css.
- Settings moved from left rail to a "Camera and style" panel under the viewer in the middle column.
- stylePresets.previewImageUrl populated via one-off script (deleted). presets.list returns it.
- Verified: tsc clean, build passes, presets endpoint returns thumbs, guest-session screenshots confirmed rendering.

## Higgsfield-style redesign (2026-08-29)
- Full restyle: Anton display font, lime #D9FF3F accent on #050605, solid dark nav (no glass), landing hero with lime span.
- Studio rebuilt as bottom composer layout (Higgsfield Cinema Studio style): fixed bottom bar with + upload, borderless prompt, preset chip, lime "Generate ✶ 2" button; option chips row opens carousel panels (preset, lens, lighting, aperture, ratio, size, retouch, reference).
- Every option is a scroll-snap carousel (option-carousel.tsx), including Size and Retouch.
- Reference library reseeded: 12 curated refs all featuring the same woman (identity-consistent), categories Portrait/Studio/Fashion/Cinematic; webp thumbs in public/refs/, PNGs in S3.
- Credits system: 10 credits per account, 2 per shoot (1 per output image) = 5 shoots. Derived from completed generations count, no schema change. credits.balance procedure + useCredits(); nav shows lime credits pill; FORBIDDEN error when out of credits.
- First-run tour: components/tour.tsx, 5 steps with spotlight, auto-runs once (localStorage ailens-tour-v1), restartable via "Take the tour".
- Verified E2E: prompt-only generation via /api/rpc/ai/generate returned 2 outputs; credits went 10 -> 8. tsc clean, build passes, 6 screenshots verified.

## Enhance prompt + AI option suggestions (2026-08-29)
- One-click "Enhance" button in the composer (between prompt input and Style chip): rewrites the typed prompt into a detailed professional direction via claude-sonnet-4.6.
- New oRPC procedure ai/enhance (routes/generate.ts): input = prompt + optional reference name + hasSource + candidate lists (presets from DB, lenses/lightings/apertures/ratios/retouches from options.ts values). No credit cost, rate limit 15/10min, usage logged as "enhance".
- providers.ts: enhancePrompt() with ENHANCE_SYSTEM_PROMPT (prompts.ts); returns JSON {prompt, stylePreset, lens, lighting, aperture, aspectRatio, retouchStrength}; server nulls any pick not verbatim in the candidate list; falls back to original prompt if rewrite is empty.
- Suggestions are highlighted, never auto-applied: lime dot (bg #D9FF3F) on any composer chip whose suggested value differs from the current pick; opening that picker shows the "Suggested" badge on the exact card. promptSug overrides analysis suggestions in panels (promptSug?.X ?? analysis?.best_X).
- Reference-aware: selected reference title is sent so suggestions can account for it.
- Verified: curl on /api/rpc/ai/enhance returned valid verbatim picks; tsc clean; build passes; browser test showed rewritten prompt, 3 chip dots, and the Suggested badge on the Golden hour lighting card.

## Option fidelity, gateway retries, take details, new landing (2026-08-29)
- Bad Gateway fix: gateway.ts fetch shim now retries up to 3 times (backoff + jitter) on 408/429/5xx/529 for every AI call.
- Option fidelity: prompts.ts exports LENS_LANGUAGE / LIGHTING_LANGUAGE / APERTURE_LANGUAGE / RETOUCH_LANGUAGE keyed by the exact option values; buildEditPrompt injects them as a "hard requirement" bulleted camera-and-light plan in both prompt-only and image-to-image branches; i2i explicitly permits reframe/recompose/background rebuild while locking identity. composeBrief input restates the same required rendering so both variation prompts carry it.
- Take details: QUALITY_SYSTEM_PROMPT now returns changes_made[] (3-6 plain sentences of visible changes); stored inside existing qualityReportJson (no schema change). Studio take card redesigned: "Take N" + lime Q pill + mono spec chips (lens/aperture/lighting short labels) + "What changed" list parsed client-side.
- Landing rebuilt: generated 3D shadow-figure hero (public/images/hero-figure.webp, 18KB), CSS-only flash burst spawning 16 instant prints of the same model from the camera flash, caption "One flash. A hundred takes.", lime pixel-dither + grain footer fade, reduced-motion safe, no horizontal scroll at 390px.
- Mobile fixes: .composer-chip (unlayered CSS) was beating Tailwind hidden utilities, so the desktop Style chip rendered on phones and widened the composer; fixed with max-sm:!hidden / sm:!hidden. Header gaps tightened on mobile. Headline xl size reduced so "photographer" fits its column.
- Verified: tsc clean, prod build passes, live E2E generation (24mm/f8/overcast) showed the hard-requirement language in the enhanced prompt and changes_made in both takes, screenshots at 1440x900 and 390x844 clean with hscroll false.

## Async generation, no more connection-killed shoots (2026-08-29)
- Root cause of MALFORMED_ORPC_ERROR_RESPONSE: ai/generate held one HTTP request open for the whole pipeline (~2 min); the preview proxy killed it and returned an HTML error page the oRPC client could not parse.
- Fix: generation is now asynchronous. generate/redo validate fast, pre-insert 2 generation rows with status "running" (launchPipeline), spawn runPipeline in the background, and return { batchId } in about 2 seconds. No long-lived HTTP request exists anymore, so the error class is eliminated.
- New ai/batchStatus procedure: returns running / completed (2 generations with signed outputUrl + sourceUrl, sorted by take) / failed (with errorMessage). 10-minute staleness guard marks a batch failed if a server restart strands rows in "running". No rate limit since it is a poller.
- runPipeline now updates the pre-inserted rows in place: completed rows get assets, prompts, quality report; rejected variations get status "failed" + errorMessage. Failed/running rows cost no credits and never appear in library or history (all three filter on status = completed).
- Client: waitForBatch() in queries/studio.ts polls every 3s up to 8 min, tolerates up to 20 consecutive transport misses; shootErrorMessage() maps any malformed/network garbage to friendly copy as defense in depth; useRefreshShootData() invalidates projects/library/credits after every shoot.
- studio.tsx: run() and redoRun() are async (mutateAsync + waitForBatch), new "shooting" state feeds the existing busy flag so progress steps, Enter key, and Generate button behave unchanged.
- Verified E2E: generate returned { batchId } in 2.3s, batchStatus polled running -> completed with 2 takes (quality 99 and 97, signed URLs present). tsc clean, prod build passes.

## Skin, color, and background preservation laws (2026-08-29)
- COMPOSER_SYSTEM_PROMPT: new "Skin, color, and background laws" block. Skin stays untouched and exactly as in the source (texture, pores, marks, moles, tone, imperfections) unless the user's written direction explicitly asks for skin changes; retouch setting only removes distractions, never alters skin surface. All colors natural and true to life, no oversaturation or artificial shifts. Background stays as it is unless the prompt explicitly asks or the selected style preset clearly requires a different setting.
- buildEditPrompt i2i branch: same three rules as a "Skin, color, and background lock" that overrides everything except the subject lock; the old "rebuild the background" permission is now scoped to reframe/recompose/extend only, never replace the location, objects, or environment unless asked.
- Prompt-only branch: added natural true-to-life color requirement.
- NEGATIVE_PROMPT: added replaced background, altered skin texture, retouched skin, unnatural color shift.
- QUALITY_SYSTEM_PROMPT: new fail conditions for smoothed/re-textured skin, background replaced without being asked, oversaturated or unnatural colors.
- Verified: tsc clean, prod build passes, dev server restarted and serving 200.

## Auto settings, per-take compare, framing fidelity (2026-08-29)
- Auto (photographer's choice): style preset, lens, lighting, aperture, and retouch carousels now start with an "Auto" card; clicking the currently selected card also toggles back to Auto. "Auto" is a plain string sentinel, no schema or API change (settingsSchema already accepts it).
- prompts.ts: new optionLine() helper renders each camera-plan bullet as either the hard-requirement language or explicit photographer's-choice language for Auto (both buildEditPrompt branches). COMPOSER_SYSTEM_PROMPT gained an "Auto settings" law: pick the best professional value, state it, commit identically in both variation prompts.
- providers.ts: composeBrief lines built by selectedLine() which handles Auto explicitly; hard-requirement sentence now says every non-Auto setting is a hard requirement.
- Framing fidelity block in the i2i edit prompt: wider framing must extend the original environment exactly (same surfaces, objects, light direction, colors, perspective, photoreal detail, never invented scenery); tighter framing (85mm/105mm) re-renders the subject at full micro-detail fidelity from the source, never inventing features; all technical settings still executed flawlessly in extended or magnified areas.
- Compare is now per take: comparePair state replaces the composer-coupled compareUrl + sourceUrl gate; Compare button shows whenever the generation has its own sourceUrl (survives removing the composer image and redo). Session history thumbnails are clickable and open the before/after slider when the generation has a source asset.
- shortOption filters "Auto" out of take spec chips; composer chips show "Auto" via the existing raw-value fallback.
- Verified: tsc clean, prod build passes, live E2E prompt-only shoot with lens/lighting/retouch = Auto completed (takes Q95 and Q92, Auto stored on rows), Playwright UI check confirmed the Auto card renders, toggle-deselect flips the Lens chip to "Auto" and back.

## Mode-aware Auto preservation + Prompt Package (2026-08-29)
- Complaint: Auto settings were relighting uploads and shifting skin tone/warmth. Fix: Auto now means PRESERVE in image-to-image and pick-best only in text-to-image.
- prompts.ts: composer Auto law split by mode; new lighting law (source lighting direction, quality, and mood stay unless the prompt asks or a non-Auto lighting is selected; exposure/DR/WB cleanup allowed, relighting not; skin tone never shifts warmer, cooler, darker, or lighter); quality checker fails skin tone shifts and unrequested lighting or mood changes; AUTO_LINES split into T2I (pick-best) and I2I (preserve); optionLine(kind, value, hasSourceImage) exported; buildEditPrompt takes optional packageLines overrides per camera line; conditional lightingLock bullet added to the i2i background lock when lighting is Auto and no lighting override exists.
- providers.ts: selectedLine takes mode; Auto plus upload returns preserve-the-source language, Auto plus prompt keeps photographer's choice; hard-requirement sentence is mode-aware.
- generate.ts: packageLinesSchema (5 optional strings, 600 chars each); generate accepts packageLines and threads it through launchPipeline and runPipeline into buildEditPrompt for both t2i and i2i; redo intentionally ignores overrides and uses stored settings; file ends with `export const generate = ai;` for the route-export lint rule.
- studio.tsx Prompt Package: client defaults switched to Auto for style, lens, lighting, aperture, retouch; new Package chip (Layers icon, "Ready" or "N custom lines") in the tools row; package panel shows the prompt plus every setting as its exact technical line, arranged in labeled rows; left value button jumps to that setting's picker; clicking a line opens an inline textarea (600 max, commit on blur, empty or default resets); Custom badge plus Reset to setting per edited line; Ratio, Size, Reference rows jump to their panels; changing a setting clears that key's custom line and shows a flash strip above the composer input with the new technical line; Enhance suggestions clear all edits; Generate first shows a 1.4s compiling card ("Prompt package / Converting your choices into a technical brief") with staggered shimmer rows, button reads Composing, then the normal shooting card; payload sends packageLines only when edits exist.
- styles.css: flash-line, pkg-reveal, pkg-shimmer keyframes with reduced-motion fallbacks.
- Verified: tsc clean, runkit lint clean, prod build passes, live t2i shoot with a custom lens packageLine completed (Q98/Q99) and the override line appears verbatim in both final prompts, Playwright confirmed chip, panel rows, inline edit with Custom count on the chip, flash strip on lens select, compiling card, and shooting state.

## Redo with changes (2026-08-29)
- redo input now accepts optional changes (trimmed, max 600 chars). When present, the redo runs with the original stored settings but the user prompt becomes the original prompt plus "Requested changes for this redo: ..." so the change reaches the composer brief and the final image prompt's user direction at every layer, and it can legitimately override the background, lighting, and wardrobe locks because it is explicit user direction.
- Plain Redo and Fix artifacts are unchanged; the combined prompt is stored on the new takes so their history shows what was asked.
- Studio: each take got a "Redo with changes" button (PenLine icon) next to Redo. It toggles an inline form under the action row: a 2-row textarea ("Describe what to change. Everything else stays the same."), a lime "Redo with these changes" button disabled while busy or empty, and Cancel. Submitting closes the form and runs the normal shooting flow.
- Verified: tsc clean, build passes, live redo with changes on a completed take finished at Q98/Q99 with the change text present verbatim in both final prompts and in the stored user prompt.

## Bonus credits + grant for test2@gmail.com (2026-08-29)
- Added bonus_credits integer column (not null, default 0) to the user table via manual ALTER (drizzle push wanted an interactive confirm; the manual ALTER is lossless) and mirrored it in auth-schema.ts.
- credits.ts: new creditsTotal(userId) = TOTAL_CREDITS + bonusCredits; balance returns per-user total/used/left. generate.ts requireCredits uses the per-user total.
- Granted bonusCredits = 100 to test2@gmail.com (id 445HZUIW8iaQf64pZJ40fsfpZkQI6EJY), verified in DB.
- Verified: tsc clean, build passes, server restarted, guest balance endpoint unchanged (10 total baseline).

## Admin section + /admin page (2026-08-29)

- New user column `is_admin` (boolean, default false) applied via manual ALTER (db:push is interactive).
- New route file `src/api/routes/admin.ts`: `adminOnly` middleware reads is_admin from DB (sessions do not carry custom columns). Procedures: me (any signed-in user), overview (totals: users, members, guests, admins, images, images today, projects, bonus credits granted), users (search + per-user shoots, credits, projects), grantCredits (+/- clamped at 0), setAdmin (self-demotion blocked).
- Web: `queries/admin.ts`, `pages/admin.tsx` (stat cards, searchable user table, per-row add credits / clear bonus / make-remove admin), conditional Admin nav link in shell, /admin route in app.tsx (non-admins see an access-required card).
- Admins: test2@gmail.com and admin@ailens.io (password Admin1234!).
- Verified: tsc, build, curl E2E on all five procedures incl. FORBIDDEN for guests and BAD_REQUEST on self-demotion, Playwright UI pass with live grant round-trip.
