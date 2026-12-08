# Decodify: The Last Ferry

Decodify is a Khulna-inspired 2D adventure built with Phaser 3 and TypeScript for the **Decode December: Online Preliminary Hackathon** (5 hours, top 50 teams qualify for the Onsite Final).

Four levels, three lives, coins, stompable enemies, springs, moving platforms, NPCs with dialogue, a level validator, and a live physics tuning panel already work out of the box. Every feature is either JSON data or a small module you can extend.

![Decodify title screen captured from the production build](docs/screenshots/title.png)

## The Khulna Adventure / Shesh Feri

A student carrying mishti home races to the last ferry through a fictional Bangladesh-inspired setting. Four registered stages: **গ্রামের পথ (Village Run)**, **খুলনার বাজার (Bazaar Rush)**, **রূপসার ঘাট (Rupsha Crossing)**, and **শেষ ফেরি (Final Escape)**. The UI is Bengali-first with an English toggle (বাংলা/EN on the title screen). The Jowar Ferry 3.0 pauses at both docks with gold/coral dock lamps, a last-call warning bell and voice, departure and arrival horns, a missed-ferry recovery, and a perfect-boarding bonus. No geographical accuracy is claimed.

All art and audio are original and generated from code (see `scripts/generate_assets.py` and `scripts/generate_audio.py`): four layered pixel-art parallax stage backdrops in a fixed palette, a cinematic title illustration, illustrated location cards, human NPC sprites (Mishti Didi, Cha Mama, Majhi Mama, and Ma waiting at home), six folk-inspired music loops, 22 sound effects, and 36 Bengali voice lines in natural human-sounding Bangla — real neural voices (bn-BD Pradeep & Nabanita, bn-IN Bashkar & Tanishaa), one per character: the hero, the dockside uncle, Majhi, Cha Mama, Mishti Didi and Ma. Every reaction, NPC line, minigame quote and the opening narration is spoken (always subtitled). The **Mishti Journey** adds optional collectible sweet boxes with retry-safe souvenir stamps, and the optional **Cha Challenge** mini-game lives next to Cha Mama's stall. Contextual Bangla humor reacts to missed ferries, splashes, and repeated deaths. The optional AI client remains disconnected; no runtime AI is used. Starter code and example assets are credited to the Decodify Starter authors; new level designs, ferry behavior, art, audio and dialogue were developed for this fork with AI assistance. The hero has a **double jump** (SPACE again mid-air) and a **SHIFT sprint**. Press **M** during play to mute everything, or **N** / the MUSIC button to toggle the background music only — voices and effects stay on. Music sits well under the voice lines and dips further while a line is speaking.

The game is fully offline. The optional starter AI client is unused by gameplay; no runtime AI guide or endpoint has been configured or verified. See `docs/AI.md` if developing an optional gateway separately. Never put credentials in browser-exposed variables.

The four-stage flow, ferry entity registration, and reusable Arcade platform physics are in `src/levels/worlds.ts`, `src/content/index.ts`, and `src/entities/JowarFerry.ts`. Press **U** on level select to unlock all stages for judging. See [submission materials](SUBMISSION.md) for the presentation outline and demo storyboard.


## Prerequisites and quickstart

Install **Node 22.12+ LTS** before the hackathon starts (`node -v` to verify).

```bash
npm ci
npm run dev
```

On Windows PowerShell, if `npm` fails with a script execution policy error, run `npm.cmd` (or use Command Prompt or Git Bash). Open the printed URL, press Enter twice, and play.

## Keep the name

The game must remain named **Decodify** across the title screen, browser tab (`index.html`), this README heading, and `package.json`. Change the levels, hero, story, mechanics, art, and audio, but keep the name so judging compares every team against the same baseline.

## Controls

| Action | Keys |
| :--- | :--- |
| Move | `A` / `D` or Left / Right |
| Jump | `Space`, `W`, `Z`, or Up |
| Pause | `Esc` or `P` |
| Restart level | `R` |
| Unlock all levels (Level Select) | `U` |
| Tuning panel | `~` (backtick) |
| Toggle sound | `M` |
| Signal the ferry from the opposite bank | Down / `S` |
| Erase saved progress | `R` twice on the title screen |

Touch devices get on-screen controls automatically. Short synthesized effects play for jumps, landings, coins, damage and completion; press **M** to mute or unmute.

## Hackathon rules and judging

- **Time and cutoff:** 5 hours. The top 50 teams qualify for the Onsite Final.
- **AI coding assistants:** Cursor, Copilot, Claude, Codex, and similar tools are allowed. Test and understand every change you submit.
- **Originality rule:** Copying tutorial examples from [docs/CHALLENGES.md](docs/CHALLENGES.md) (`Bouncer`, `Gem`, `npc.keeper`) unchanged only meets the minimum `R3`/`R4` baseline. High Creativity scores require original mechanics, enemies, level design, or visual identity.
- **Deliverables:** Your GitHub repository (or project folder), a **2 to 5 minute demo or explanatory video** showing your changes and gameplay, and a short change summary in your README (plus offline AI proof if you implement the AI track; a live URL is optional).

### Scoring rubric (100% Base + Up to 15% Bonus)

| Criterion | Weight | What judges look for |
| :--- | :---: | :--- |
| Gameplay and Fun | 30% | Playable, readable, fair progression, enjoyable for a first-time player |
| Technical Execution | 25% | Clean data-driven code, zero console errors, passes `npm run check` |
| Creativity and Identity | 25% | Original mechanics, enemies, level ideas, art, or theme |
| Craft and Polish | 20% | Controls, visual readability, juice, feedback, audio |
| AI Integration (Optional Bonus) | Up to +15% | Runtime AI feature (dialogue, levels, cast) with graceful offline fallback |

A strong non-AI game competes at full 100% weight. If you add AI, the game must still boot and finish with the AI gateway switched off.

## What is in the box

- **1-1 "Village Run"**, **1-2 "Bazaar Rush"**, **1-3 "Rupsha Crossing"**, and **1-4 "Final Escape"**, plus `_template.json` for new levels.
- **Procedural canvas art** in `src/core/textures.ts`, plus ready-to-load PNG examples in `public/assets/`.
- **Live tuning panel** (`~`) to adjust gravity, jump height, and acceleration during play.
- **Level validator** (`npm run validate`) checking ragged maps, unknown legend characters, spawns inside walls, and missing goals.
- **Unit and E2E tests** via Vitest and Playwright (`tests/`).
- **Optional AI seam** in `src/ai/client.ts` (`ask`, `askJson`, `askLines`, `25 s` timeout) wired through Vite's `/llm` dev proxy for FreeLLMAPI or any OpenAI-compatible `/v1` endpoint. Read [docs/AI.md](docs/AI.md) before using it.

## Project map

```text
src/
  main.ts                 Phaser config + scene list
  types.ts                shared, Phaser-free data types
  ai/client.ts            optional OpenAI-compatible client (unused by default)
  config/                 game size, depth, physics tuning, themes
  core/                   event bus, entity registry, procedural art, animations
  content/                hero spec + custom entity registrations
  data/legend.ts          map character -> tile kind rules
  entities/               Player, Enemy, Walker, Coin, Npc, Goal, MovingPlatform
  levels/                 worlds.ts + world1/*.json
  scenes/                 Boot, Title, LevelSelect, Game, HUD, Pause, Result
  systems/                input, save, run state, level builder
  ui/                     Button, TuningPanel, TouchControls
  utils/                  math, level validation
public/
  assets/                 custom character PNGs
  audio/                  optional sound files (Challenge 11)
scripts/
  validate-levels.ts      level JSON validator
  verify-submission.ts    one-command pre-submission check (npm run check)
docs/                     CHALLENGES.md, CHARACTERS.md, AI.md, EXTENDING.md, LEVEL_FORMAT.md, TUNING.md, ASSETS.md, Decodify_Problem_Statement.pdf
```

## Common tasks

| I want to... | Do this |
| :--- | :--- |
| Draw a character | Put art in `public/assets/`, load in `PreloadScene`, point a texture key at it |
| Change the hero's look | Draw a 256x32 sheet and point `PLAYER_SPEC.texture` at it |
| Change how the hero moves | Subclass `Player` and return it from `createPlayer` |
| Add an NPC | Add `"type": "npc.keeper"` in level JSON, or register a type in `src/content/index.ts` |
| Add an enemy | Copy `Walker`, change `tick()`, register in `src/content/index.ts` |
| Add a level | Copy `_template.json`, import and add it in `src/levels/worlds.ts` |
| Change physics feel | Press `~` and tune live, then copy values into `src/config/physics.ts` |
| Add sound | Follow [CHALLENGES.md](docs/CHALLENGES.md#challenge-11--give-it-a-voice) |
| Add runtime AI (Bonus) | Follow [docs/AI.md](docs/AI.md) |

## Scripts and submission check

Run `npm run check` before submitting. It verifies that the `Decodify` name is intact, checks `src/` for hardcoded API keys, and runs `validate`, `typecheck`, `test`, and `build`.

| Command | What it does |
| :--- | :--- |
| `npm run dev` | Start Vite dev server with hot reload |
| `npm run check` | Run Decodify identity check, secret scan, `validate`, `typecheck`, `test`, and `build` |
| `npm run build` | Type-check and build static files into `dist/` |
| `npm run preview` | Serve the production build locally |
| `npm run typecheck` | Run `tsc --noEmit` |
| `npm test` | Run Vitest unit tests |
| `npm run test:e2e` | Run Playwright smoke test (`npx playwright install chromium` once) |
| `npm run validate` | Validate every level JSON |
| `npm run format` | Run Prettier across the project |

## Deploying (optional)

`vite.config.ts` sets `base: './'`, so `dist/` works on Vercel, Netlify, or GitHub Pages. Never commit `.env.local` or put real provider keys in `VITE_` variables.

## Note for organizers and judges

Read [docs/Decodify_Problem_Statement.pdf](docs/Decodify_Problem_Statement.pdf) and [docs/CHALLENGES.md](docs/CHALLENGES.md) before kickoff. On Level Select, press **`U`** to unlock every level in a team's build immediately so you can reach custom levels in seconds.

## Validation

`npm run check` passes with four valid levels, TypeScript, 30 unit tests and the production build. Four system Chromium tests cover boot, movement, progression, ferry riding and the final-life versus goal collision. See [release audit](RELEASE_REPORT.md) for gameplay coverage and deployment status. Vite reports a large bundle warning.

Restarting a stage rolls back that attempt’s coins and score while preserving earlier stages and remaining lives. Level bests track stage earnings. Hold Down or S at the bank to bring forward departure when a ferry is waiting on the other side. The countdown still gives passengers a warning.

## Deploy the verified build on Vercel

The configured production address is [decodify-starter.vercel.app](https://decodify-starter.vercel.app/). Use the existing Vercel project linked to `Forwork8/Decodify_Starter`. Select `main` as the production branch, keep the repository root, and use the Vite framework preset. Set Node.js to 22.x or 24.x, the install command to `npm ci`, the build command to `npm run build`, and the output directory to `dist`. No environment variables are required. After deployment, open the public address in a private browser window and verify the title and the first level before sharing it with judges!
