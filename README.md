# The girls' jumper

Keira and Mila bounce up through the inside of a couch. A standalone copy of the jumper from The Thirteenth Hour.

**Start with [STARTER_NOTE.md](STARTER_NOTE.md).** It covers the game, the build, Luke's rules and the first jobs.

**The save script is in the page** (`keira.html`, near the top), so a build no longer touches the family's save in the house game. Never take it out, and never rename a save.

**Round one (2026-12-29)**
- The opening story plays on the first visit. Lost things go in a Finds box on the start screen; the count lives in the Book's save. A one-of-a-kind find still stops turning up once it is found.
- Safe landings from Dad's version, in `src/main.ts` under "SAFE LANDINGS". Luke likes the tilt as it is, so the tilt is unchanged.
- The girl is picked on the start screen only: no swap badges or number keys in the climb (`tools/couch-round/onegirl.cjs`).

**Round two (2026-12-29)**
- Coins, buttons and thread are saved the moment they are picked up, in `purse.v1` (`src/purse.ts`). Coins are for the store, buttons and thread for new clothes. Neither the store nor the clothes exist yet.
- What is picked up flies to its counter (`src/pickups.ts`, borrowed from Dad's version). Buttons come about every 50 m, thread about every 100 m (`tryGood` in `src/world.ts`).
- Brick Man is a toy figure now (`src/lost.ts`). Keep toy makers' names and logos off him.
- The start page has what is saved up at the top left and a settings button at the top right (Book, Finds, sound). On a short screen the end ticket scrolls and AGAIN stays put.
- Checks: `tools/couch-round/goods.cjs`, and `screens.cjs` for short and tall screens.
- Still open: the door at the top, what the brass key is for, earning George and the owl, what pennies buy.

- Test link: `npm run build`, then `node tools/test-link/make.mjs dist-test`. The notes are in that file.
- Checks: `tools/couch-round/safe.cjs` (safe landings, story, Finds box) and `sweep.cjs` (every seat can be reached).
- Build: `npm ci`, then `npm run build`. The game page is `dist/keira.html`.
- Play the original: https://lukas411-netizen.github.io/up-to-no-good/jumper/
