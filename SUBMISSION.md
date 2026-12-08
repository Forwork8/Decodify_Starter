# Decodify: The Khulna Adventure — Shesh Feri

## Project summary

Decodify follows a student hurrying toward the last ferry through a fictional landscape inspired by Khulna. Four compact platforming stages travel from village paths and a bazaar to the Rupsha crossing and a final escape. Players jump hazards, collect coins, meet chatty locals, and walk aboard the Jowar Ferry — its deck is level with the ghat. The ferry waits at each dock, warns before departure with a bell and a voice line, carries its passenger across, and returns for another attempt. The game is Bengali-first (English toggle available): layered pixel-art parallax backdrops in a fixed palette, six folk-inspired music loops, 22 synthesized sound effects, seven subtitled Bengali voice lines, an optional Mishti Journey collectible run with souvenir stamps, and an optional Cha Challenge timing mini-game at Cha Mama's stall. All art and audio are generated from code. The game runs entirely without an AI service or network connection.

## Original gameplay innovation

The Jowar Ferry turns a moving platform into a timed crossing. Dock lamps (gold = boarding, coral = last call) plus the on-board countdown, a warning bell with a Bengali voice line, and departure/arrival horns make every state readable without color alone. The deck is level with the ghat, so boarding is a walk — desktop holds Down/S, mobile uses the contextual bell button; the same button rings for an earlier return at the far bank. Missing the ferry is always recoverable. Perfect boarding during last call awards a one-time bonus. The optional Mishti Journey collectibles use stable ids so retries can never duplicate rewards, and the Cha Challenge mini-game grants a one-time Cha Master stamp.

## Five slides

1. **Concept — Catch the last ferry.** A short Khulna-inspired platform adventure. *Capture:* actual title screen.
2. **Journey — Four stages.** Village Run, Bazaar Rush, Rupsha Crossing, Final Escape. *Capture:* level-select screen after pressing U.
3. **Mechanic — Read the dock, board, ride.** The ferry waits, warns, crosses and returns. *Capture:* player on the ferry with its status visible.
4. **Architecture — Small and data-driven.** Phaser 3, TypeScript, JSON levels, entity registry, Arcade physics, procedural art. *Capture:* ferry source and a level JSON in the editor.
5. **Evidence — Verify before submission.** Show the passing check and state remaining playtesting. *Capture:* actual `npm run check` output; do not substitute a mock screenshot.

Download the [five-slide presentation](docs/Decodify-Presentation.pptx). Production captures: [title](docs/screenshots/title.png), [level select](docs/screenshots/level-select.png), [ferry ride](docs/screenshots/jowar-crossing.png), and [final result](docs/screenshots/final-result.png).

## 2:45 demo narration and storyboard

| Time | Show | Narration |
| --- | --- | --- |
| 0:00–0:20 | Title and level select | “This is Decodify: The Khulna Adventure. A student is trying to catch the last ferry.” |
| 0:20–0:50 | Village Run and Bazaar Rush | “The journey begins on village paths and through the bazaar. Move, jump, collect coins and watch for hazards.” |
| 0:50–1:30 | Rupsha Crossing; board and ride | “At the ghat, the Jowar Ferry waits for passengers. Gold means board; coral warns it is leaving. If you miss it, wait for its return.” |
| 1:30–1:50 | Final Escape | “The final stage combines two crossings with familiar obstacles. The U shortcut lets judges inspect all four stages.” |
| 1:50–2:15 | Ferry class, registry, JSON | “The ferry extends the starter platform, so it uses the same rider-carrying physics. Levels and entity placement are data-driven.” |
| 2:15–2:35 | Run `npm run check` | “The check validates levels, types, unit tests and the production build. The game has no runtime AI dependency.” |
| 2:35–2:45 | Completion screen | “Thanks for playing Decodify. Ferry-o dhorsen, deadline-o dhorsen!” |

The 2:45 release video uses a browser recording of the keyboard-only run, with synthesized narration and engineering and result cards.

## Technical architecture

Vite builds a Phaser 3/TypeScript game. `src/levels/worlds.ts` registers JSON stages; `LevelManager` builds maps and spawns registered entities. `JowarFerry` extends `MovingPlatform` and uses `GameScene` rider carrying. Phaser scenes handle title, game, HUD, pause and results; `SaveManager` stores unlocks and bests locally. Canvas-generated textures and Web Audio cues need no downloaded game assets.

## Evidence and limits

- **Implemented:** four registered stages; ferry wait, warning, travel and return; local NPC dialogue; mute control; procedural art; offline base game.
- **Tested:** `npm run check` exits 0: four valid maps, typecheck, 30 unit tests and production build. A production browser audit checked fresh title, U, safe settled spawns, movement, jumping, pause/resume/restart, sequential unlocks and final result; goal checks used a teleport shortcut. Four Chromium tests cover ferry boarding, riding, return, and denial of completion after a fatal hit. A fresh keyboard-only production playtest completed all four levels in sequence and rode all three Jowar crossings.
- **Untested:** an exhaustive softlock assessment and public Vercel verification. The optional AI client is not wired into gameplay; no live AI endpoint or malformed AI response has been tested. No runtime AI bonus is claimed.
- **Planned:** verify public Vercel access, upload the edited demo, and submit. Nothing has been submitted or deployed.

## Install, run and validate

Requires Node.js 22.12 or newer and npm. In the repository directory:

```sh
npm ci
npm run dev
```

Open the Vite address printed by the command. Use A/D or arrows to move, Space/W/Z/Up to jump, Esc/P to pause, R to restart, M to mute and U on level select to unlock all stages. Run `npm run check` for the required validation. `npm run build` then `npm run preview` serves the production build locally. `npm run test:e2e` requires Playwright Chromium (`npx playwright install chromium`); this environment used system Chromium because the browser download was blocked.

[Configured production address](https://decodify-starter.vercel.app/) · [Full screenshot set](docs/screenshots)

## Submission checklist

- [x] Complete all four stages sequentially using normal input and verify final completion.
- [ ] Run `npm run check` on the exact final revision.
- [x] Capture the playable build and produce a 2:45 demo with gameplay and engineering notes.
- [ ] Upload the delivered MP4 where the official entry form can access it.
- [ ] Review README credits and offline AI disclosure; verify no credentials or `.env.local` are tracked.
- [ ] Push the final reviewed branch to the participant fork and submit the repository and video through the event's official process.
