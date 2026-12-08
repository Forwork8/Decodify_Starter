# Decodify release audit

Compared with the independent review baseline at `c74485e`. Gameplay and tests were verified at `8986cd10c49c5a842eac9dd098b2635c8b4da873`. Build verification uses production Vite assets and local Chromium. The review’s 48/100 was a provisional static assessment.

| Gate | Status | Evidence |
| --- | --- | --- |
| R1 · Identity | PASS | Decodify passes the official identity check. |
| R2 · Playable build | PASS | Production preview, ordinary movement and ferry boarding, return, and progression checks passed. One fresh keyboard-only run cleared all four stages with 23 coins, 230 points and two lives remaining. |
| R3 · New levels | PASS | Rupsha Crossing and Final Escape remain registered and include optional boardwalk collectibles. |
| R4 · Original mechanic | PASS | The Jowar Ferry has boarding and warning states, rider transport, and a bank signal that accelerates its return. |
| R5 · Polish | PASS | Illustrated location cards, village and bazaar scenery, dock lanterns, a ferry countdown, and a homecoming result. |
| R6 · Documentation | PASS | README covers setup, credits, controls, scoring, and offline play. |
| R7 · Check and submission | FAIL | The required repository check passed. The recording and presentation are ready for review. Official submission is pending. |

- `npm run check` exited 0 with four validated maps, passing TypeScript, 30 unit tests, and a production build. The existing large bundle warning remains.
- The Chromium suite exited 0 with four tests on the release branch. Tests covered title and movement, Jowar boarding/carry/return, goal-based progression, and a fatal-hit collision that must prevent an unlock. This environment used installed Chromium and a temporary Playwright configuration.
- The ordinary-input run entered from Title and reached all four goals in sequence without teleports or judge unlocks. It boarded all three Jowar crossings and recorded the final result.
- The mobile Chromium check verified touch navigation from title to level select and canvas fit. Simultaneous touch inputs and a comprehensive pause/restart/death test at each ferry state remain untested.
- Retry rewards roll back to the stage-entry totals while lives stay spent. Bests record stage earnings. Input blur clears queued jumps, NPC lines trigger on entering proximity, and newer HUD messages cancel older timers. Malformed saves are sanitized and tuning settings are bounded. The optional AI module remains disconnected.
- GitHub exposed a successful Vercel check for the baseline. This environment’s proxy returned HTTP 403 at CONNECT for the public production host. A provider success status and a local production preview do not verify anonymous access to the live game.

The [baseline captures](https://github.com/Forwork8/Decodify_Starter/tree/c74485e34e9d6043db6af268b319e774ce18685b/docs/screenshots) show the earlier build. The [updated captures](docs/screenshots) show all four stages, the ferry, the homecoming screen and mobile level select. See `SUBMISSION.md` for slide and video details.


## Internal rubric estimate

| Criterion | Estimate | Basis |
| --- | ---: | --- |
| Gameplay and fun | 22/30 | Full observed run, optional boardwalks, and better recovery. Some crossings still share the same timing challenge. |
| Technical execution | 24/30 | Official check, deterministic ferry timing, browser progression and fatal-hit coverage. Public access and thorough mobile inputs remain unverified. |
| Creativity and identity | 17/25 | Local story, signage and a useful ferry signal. Two stages retain substantial starter structure. |
| Craft and polish | 16/20 | Distinct location art, countdown, sound and homecoming. Visuals are lightweight and some scenery repeats. |
| Total | 79/100 | Internal judgment. No official score or qualification is claimed. |
| Runtime AI | 0/15 | The game uses local dialogue and has no live model integration. |
