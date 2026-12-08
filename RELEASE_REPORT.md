# Decodify release audit

Compared with the independent review baseline at `c74485e`. Build verification uses production Vite assets and local Chromium. The review’s 48/100 was a provisional static assessment.

| Gate | Status | Evidence |
| --- | --- | --- |
| R1 · Identity | PASS | Decodify passes the official identity check. |
| R2 · Playable build | PASS | Production preview, ordinary movement and ferry boarding, return, and progression checks passed. Keyboard runs reached every goal across separate sessions. |
| R3 · New levels | PASS | Rupsha Crossing and Final Escape remain registered and include optional boardwalk collectibles. |
| R4 · Original mechanic | PASS | The Jowar Ferry has boarding and warning states, rider transport, and a bank signal that accelerates its return. |
| R5 · Polish | PASS | Illustrated location cards, village and bazaar scenery, dock lanterns, a ferry countdown, and a homecoming result. |
| R6 · Documentation | PASS | README covers setup, credits, controls, scoring, and offline play. |
| R7 · Check and submission | FAIL | The required repository check passed. Competition video and official submission are pending. |

- `npm run check` exited 0 with four validated maps, passing TypeScript, 30 unit tests, and a production build. The existing large bundle warning remains.
- The Chromium suite exited 0 with four tests on the release branch. Tests covered title and movement, Jowar boarding/carry/return, goal-based progression, and a fatal-hit collision that must prevent an unlock. This environment used installed Chromium and a temporary Playwright configuration.
- The mobile Chromium check verified touch navigation from title to level select and canvas fit. Simultaneous touch inputs and a comprehensive pause/restart/death test at each ferry state remain untested.
- Retry rewards roll back to the stage-entry totals while lives stay spent. Bests record stage earnings. Input blur clears queued jumps, NPC lines trigger on entering proximity, and newer HUD messages cancel older timers. Malformed saves are sanitized and tuning settings are bounded. The optional AI module remains disconnected.
- GitHub exposed a successful Vercel check for the baseline. This environment’s proxy returned HTTP 403 at CONNECT for the public production host. A provider success status and a local production preview do not verify anonymous access to the live game.

The [baseline captures](https://github.com/Forwork8/Decodify_Starter/tree/c74485e34e9d6043db6af268b319e774ce18685b/docs/screenshots) show the earlier build. The [updated captures](docs/screenshots) show all four stages, the ferry, the homecoming screen and mobile level select. See `SUBMISSION.md` for slide and video details.
