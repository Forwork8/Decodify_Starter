# Decodify release audit

The requirements below follow section 2 of the included official problem statement. Audited 8 December 2026 on the current working tree.

| Requirement | Status | Evidence or outstanding work |
| --- | --- | --- |
| R1: identity | PASS | `npm run check` verifies Decodify in the title scene, browser tab, README heading and package name. |
| R2: playable end to end | NOT TESTED | Fresh production preview, safe settled spawns, controls, pause/resume/restart, sequential unlocks and final result passed. Goals were triggered by moving the player to them; no complete normal playthrough or full softlock assessment has been completed. |
| R3: new or expanded levels | NOT TESTED | Two new maps are registered and pass validation. Ferry boarding and riding in 1-3 passed; full physical reachability of every route remains unverified. |
| R4: custom entity or mechanic | PASS | Jowar Ferry is registered; automated Chromium test boards, rides and observes the return. |
| R5: polish and feedback | PASS | Visuals, HUD, sound, dialogue and progression feedback are present. |
| R6: README | PASS | Levels, mechanics, controls, credits and offline AI behavior are documented. |
| R7: repository, check and video | FAIL | `npm run check` passes, but the required 2–5 minute demo has not been recorded or submitted. The latest local changes also need to be pushed before remote submission. |

## Command evidence

- `npm run check`: exit 0, identity and source secret checks passed, four level files valid with zero warnings, typecheck passed, 27 unit tests passed, production build passed. Vite warns about the large JavaScript bundle.
- Production browser audit against `npm run preview` on port 4318: exit 0, fresh title/select, U, four grounded spawns, movement, jump, pause, resume, restart, sequential unlocks and final completion. All four goals were reached by teleporting, not by traversing the maps. No browser console errors in this run. Requests to the optional AI route were blocked; gameplay did not depend on them. This is not a test of AI integration.
- `npx playwright test --config /tmp/decodify-playwright.config.mjs --workers=1`: exit 0, three Chromium tests passed. The temporary configuration uses system Chromium and a Vite lock override because Playwright's browser download was blocked and an old preview process left a stale lock.
- `git diff --check`: exit 0. No tracked `.env.local` or `node_modules`; `.env.example` is intentionally tracked. The verifier scans source for common hardcoded keys; a pattern scan of tracked files found no matching private keys or common token forms. This is not a guarantee that all possible secrets are absent.

## Level inspection and remaining work

The 1-3 and 1-4 maps have rectangular 64-column rows, clear starts above solid ground, and one goal on the far solid bank. Their gaps are 10 tiles in 1-3 and 8 and 9 tiles in 1-4; registered ferries bridge the corresponding docks and return. Automated map validation does not establish that jumps, enemy encounters or every ferry transition are physically beatable. A full player-controlled run across all levels remains required before release.

The optional AI client is unused by gameplay. Live AI and malformed responses have not been verified, and no runtime AI bonus is claimed. Complete the continuous playthrough, record the required demo, review the final files, push the final branch to the participant fork and submit through the event's official process. No deployment or submission has been made.
