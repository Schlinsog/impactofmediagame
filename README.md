# Static Falls: A Media Literacy Mystery

A retro, pixel-art point-and-click adventure for **Media Literacy Unit 1: Self Reflection**. It's built for flipped learning: students explore a small town where THE FEED has stolen the Broadcast Tower's five Signal Tubes. To win each tube back, they watch embedded videos (or read Professor Kinescope's recap, delivered by a floating head in an old CRT TV, optionally read aloud), answer comprehension and reflection questions, and collect their journal assignments.

## What students do

| Location | Unit content |
| --- | --- |
| Main Street | The Unit 1 Essential Questions (bulletin board) |
| Room 101 (Ms. Okafor) | What is media, Zones of Information, Daily Journal rules, Journal #1 |
| Night Owl Diner (Rosa & Gus) | 4-day media tracking, the Media Diary example, Active vs. Passive consumption |
| Frank's TV Repair (Prof. Kinescope) | Algorithms (PBS *Above The Noise* video), More About Algorithms (Cathy O'Neil, *The Social Dilemma* clip), Journal #2 |
| Feedback Loop Arcade | Ava's worked case study, then Case Studies #1–3 (Jordan, Marcus, Priya) |
| Broadcast Tower (THE FEED) | Filter Bubbles (Eli Pariser), Neil Postman, Journal #3, a closing reflection on the Essential Questions |

Every written answer goes into the student's **Field Notes**, which they can copy, download as `.txt`, or print to turn in. Progress saves automatically in the browser (localStorage). Nothing is sent to a server.

## Tech

- TanStack Start + React 19 + TypeScript, deployed on Netlify
- Original AI-generated pixel-art backgrounds (`public/img/`), served through the Netlify Image CDN
- Character, item and TV-head sprites drawn in code as SVG pixel grids (`src/game/sprites.tsx`)
- YouTube (privacy-enhanced) and PBS embeds, with text recaps and browser speech synthesis as a fallback

## Run locally

```bash
pnpm install
netlify dev        # or: pnpm dev
```

Open the printed URL. `netlify dev` is recommended because it emulates the Netlify Image CDN that serves the scene backgrounds.

## Editing the content

All lesson text, questions, video links, recaps and journal prompts are in `src/game/content.ts`. Locations, hotspots, characters and progression are in `src/game/scenes.ts`.
