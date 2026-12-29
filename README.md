# The girls' jumper

Keira and Mila bounce up through the inside of a couch. A standalone copy of the jumper from The Thirteenth Hour.

**Start with [STARTER_NOTE.md](STARTER_NOTE.md).** It covers the game, the build, Luke's rules and the first jobs.

**The save script is in the page** (`keira.html`, near the top), so a build no longer touches the family's save in the house game. Never take it out, and never rename a save.

**Round one (2026-12-29)**
- The opening story plays on the first visit. Lost things go in a Finds box on the start screen; the count lives in the Book's save. A one-of-a-kind find still stops turning up once it is found.
- Safe landings from Dad's version, in `src/main.ts` under "SAFE LANDINGS". Luke likes the tilt as it is, so the tilt is unchanged.
- The girl is picked on the start screen only: no swap badges or number keys in the climb (`tools/couch-round/onegirl.cjs`).
- Still open: the door at the top, what the brass key is for, earning George and the owl, what pennies buy.

- Test link: `npm run build`, then `node tools/test-link/make.mjs dist-test`. The notes are in that file.
- Checks: `tools/couch-round/safe.cjs` (safe landings, story, Finds box) and `sweep.cjs` (every seat can be reached).
- Build: `npm ci`, then `npm run build`. The game page is `dist/keira.html`.
- Play the original: https://lukas411-netizen.github.io/up-to-no-good/jumper/
