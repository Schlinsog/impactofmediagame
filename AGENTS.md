# AGENTS.md

## Project overview

**Static Falls** is a client-only, retro point-and-click adventure game used as a flipped-learning activity for Media Literacy Unit 1 ("Self Reflection"). It's a TanStack Start app with one page route (`/`) that renders the game. Game progress and student answers persist in `localStorage` (key `static-falls-save-v1`) and are also synced to Netlify Database under an 8-character **resume code** so students can continue on another device. Students can also download/upload a JSON save file as a backup, and they export their answers themselves from the Field Notes panel.

## Key directories

```
src/
  routes/__root.tsx   HTML shell, siteName/siteDescription, Google Fonts (Pixelify Sans, VT323)
  routes/index.tsx    Renders <Game/> inside .game-page and imports game.css
  game/
    content.ts        ALL learning content: videos (embed + recap), lessons (steps), journals, items
    scenes.ts         Scenes, hotspots, NPCs, verb handlers, map gating, objective() hints
    Game.tsx          Engine: title screen, stage, walking, verbs, inventory, dialog, overlays
    LessonPanel.tsx   Runs a lesson's steps (info, video, mc, multi, classify, text, journal)
    VideoTV.tsx       In-game CRT: embedded video tab + Kinescope recap tab (typewriter + speech)
    Panels.tsx        Map, Field Notes (copy/download/print), Journal, Ending panels
    show.ts           Static Falls LIVE! game show: question pools, seeded plan, scoring, Show Pass + verification codes
    GameShow.tsx      Game show overlay (pass gate, rounds, lifelines, wager, Final Broadcast, scorecard)
    TeacherTools.tsx  Teacher page at #teacher: make Show Passes, check a scorecard, print the Golden Ticket
    sprites.tsx       SVG pixel-grid renderer, character builder, Kinescope head, FEED eye, item icons
    state.ts          GameState type, localStorage save/load, wordCount
    a11y.tsx          Accessibility settings (provider, panel, useModal focus trap, live-region announce, speech)
    game.css          All game styling (plain CSS, container-query units)
  cloud.ts            Client for the save API: create/push/fetch, reconcile(local, cloud)
src/routes/api.saves.ts        POST /api/saves → { code, rev }
src/routes/api.save.$code.ts   GET / PUT /api/save/:code (PUT 409s if another device saved since)
src/server/saves.ts            Validation + Drizzle queries for saves
db/schema.ts                   `saves` table (code PK, name, data jsonb); migrations in netlify/database/migrations
public/img/           Generated scene backgrounds (1376×768 PNG + a .webp copy of each): street, classroom, diner, tvshop, arcade, tower
src/game/hosting.ts   STANDALONE / CLOUD_SAVES flags and bgUrl() (Image CDN on Netlify, local .webp when standalone)
standalone/           index.html + main.tsx for the standalone static build (vite.pages.config.ts → dist-pages/)
standalone/github-pages-workflow.yml   Copy of .github/workflows/github-pages.yml on GitHub (publishes the standalone build to Pages on push to main; added on GitHub by hand)
```

## Architecture notes

- **Content vs. world.** `content.ts` holds *what* students learn (Lesson → Step[]). `scenes.ts` holds *where* it's triggered. Handlers receive a `Ctx` (`say`, `lesson`, `give`, `flag`, `goto`, `open`…). Lesson rewards and outro lines live on the lesson. Cross-lesson effects (the arcade's green tube, the ending) are in `completeLesson` in `Game.tsx`.
- **Coordinates are percentages of the 16:9 stage.** Hotspot `rect` = `[x, y, w, h]` in %, measured against the 1376×768 backgrounds. If you regenerate a background, re-measure its hotspots. NPC hit-boxes are computed from their sprite size and position.
- **Depth scaling.** Each scene has a `walk` box and a `scale: [backH, frontH]`. Sprite height (in % of the stage) is interpolated by y.
- **Progression** is linear and follows the slide order. It's enforced by `MAP_LOCATIONS[].locked` and by NPC dialog checks: classroom → diner → TV shop → arcade → tower.
- **State updates** go through `update(fn)` in `Game.tsx`, which mutates `stateRef` synchronously, so scene scripts can `give()` and then `has()` in the same handler. It stamps `savedAt`, saves to localStorage and schedules a cloud sync (debounced 1.5 s, flushed on tab hide/close and on reconnect).
- **Cloud saves.** The first sync creates the resume code and shows it to the student (`CodeNotice`). Each save carries `rev` (server revision last synced) and `syncedAt`. PUT only succeeds if the client's `rev` matches the stored one; otherwise the game blocks syncing and shows `ConflictPanel` so the student picks which copy to keep. Sync bookkeeping uses `patch()`, not `update()`, so it doesn't count as play. If the server is unreachable the game keeps working from localStorage and retries.
- **Answer keys** in `state.answers`: text and mc steps use the step `id`. Classify steps use `${id}:${i}` and `${id}:${i}:why`. Videos the student has watched or read use `video:${videoId}`. Changing step ids orphans saved answers.
- **Video gating:** the questions after a video unlock either after 45 s on the Watch tab, or when the student reaches the last recap page. Recaps are summaries in Kinescope's voice, not verbatim transcripts. Keep them labelled that way.
- **Static Falls LIVE!** is the summative game show after the Essential Questions. It needs a Show Pass, which the teacher makes on the `#teacher` page after reading a student's Field Notes. A pass is derived from the student's save `name` (`passFor` in `show.ts`), so it only works for that name. The show opens from the tower console, the ending panel, ☰ Menu, and the title screen (for students whose save is gone). Progress lives in `state.show`: `run` holds the seed, picks and lifelines so closing the show resumes the same questions, and the first finished run becomes `official`, which is locked. Later runs are practice. Everything runs in the browser, so passes and verification codes are a classroom checkpoint, not security. Keep question `id`s unique. Changing the pools changes the questions in runs that are in progress, because plans are rebuilt from the seed.
- Speech bubbles use each speaker's colour from `SPEAKERS`. Kinescope speaks from the bench TV in the TV shop and from a portrait TV everywhere else.

- **Accessibility.** Settings live in `a11y.tsx` under their own localStorage key (`static-falls-a11y-v1`), separate from the save. They apply as classes on `.a11y-root` (`a11y-simple`, `a11y-large`, `a11y-contrast`, `a11y-font`, `a11y-calm`). "Accessible controls" (`a.simple`) swaps the verb HUD for `AccessibleHud` (a list of things and actions built from `actionsFor()`), skips walking, shows dialog in a focused `.caption-box`, and hides the stage from screen readers. Every panel uses `useModal` (focus in, Tab trap, Escape, focus restore). Every dialog line goes to a polite live region through `announce`. Font sizes are written as `calc(… * var(--ts, 1))` so Larger text can scale them. Keep that pattern for new text.

- **Two builds.** The Netlify build (`vite.config.ts`, TanStack Start) has cloud saves and the Image CDN. The standalone build (`pnpm build:pages`, served on GitHub Pages because the school network blocks netlify.app) sets `VITE_STANDALONE=1`: no resume codes, no network calls for saves, backgrounds load from `public/img/*.webp`, and students move progress between computers with the save file. Gate anything that calls `/api/*` or `/.netlify/*` behind `CLOUD_SAVES`/`bgUrl`. If you regenerate a background PNG, regenerate its .webp too.

## Conventions

- TypeScript strict mode with `noUnusedLocals`/`noUnusedParameters`.
- The game UI uses plain CSS in `game.css` (not Tailwind) so the pixel look stays self-contained. The shadcn components in `src/components/ui` are template leftovers and aren't used by the game.
- Backgrounds are referenced through the Netlify Image CDN (`/.netlify/images?url=/img/<file>&w=…&fm=webp`).
- The art is original. Keep it that way: don't copy characters, art or logos from existing commercial games.
