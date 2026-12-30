# The girls' jumper: starter note for its own project

Written 2026-12-29 from The Thirteenth Hour project. For the Claude who picks this up, and for Luke.

**The job:** develop this jumper as a standalone game. Luke, 2026-12-29: "Keep that exact jumper game so we can develop it as a standalone." The same day he picked it as the main climber. Dad's version is kept to borrow from, and nothing gets deleted. Splitting the work into new projects is still a proposal.

## 1. Getting the source into the new project

**The source is on GitHub:** https://github.com/lukas411-netizen/girls-jumper (public, branch `main`). Luke made the repo on 2026-12-29. Commit `365df82` is the untouched original; the commits after it only added notes, the save script file and a `.gitignore`.

**For Luke:** add that repo to the new project in its Project settings. If Claude can't see it, reconnect at https://claude.ai/connect-github.

**Nothing is published from this repo yet, on purpose.** Do the save fix in section 5 first.

A public repo means anyone can read the code, including the girls' first names. Real photos never go in; the pictures in the source are all game screenshots.

## 2. What the game is

The title on screen is **Couch World**. Keira and Mila bounce up through the inside of a couch: sofas, forks, spoons and popcorn to land on, lost things to find, odd creatures to kick or stomp. You climb until you fall.

- **Controls:** tilt, drag, or arrow keys to steer. Tap or space is the move: Keira's spin kick, Mila's flying punch. The girl is picked on the start screen and stays for the whole climb (Luke, 2026-12-29: no swapping mid-climb).
- **Six zones:** Under the Cushions (0 ft), The Springs (500), The Lining (1,300), The Back of the Couch (2,300), Where the Light Stops (3,600), The Stuffing (4,800). Weather, with calm between: puffs of warm air 700 to 1,100, wind 1,300 to 1,900, rain 2,300 to 3,200, snow 3,600 to 4,600, thunderstorm 5,000 to 6,000, then round again (`PLAN` in `src/weather.ts`). Where each creature first turns up and the surprises (TV 400, somebody sits down 1,200, the Eye 2,100, lights out 3,500, a night light 4,700, the huge shape 6,100) are in `src/climb.ts`. It stays dark from 3,500 to 4,700, and static sparks start at 4,810 (`src/static.ts`). Heights are shown in feet and kept in metres (`src/feet.ts`). Luke has climbed to about 3,600 ft.
- **To collect:** pennies, dimes and quarters (score only here), 13 kinds of lost things, and a 47-page Book of Weird Things.
- **The look:** "lost and found": letter tiles, name stickers, tickets, a tape measure for height. Luke chose it.
- **Made with** Three.js 0.170, TypeScript and Vite. Sound is made in code; there are no audio files.

## 3. Where everything is

| What | Where |
|---|---|
| Play it | https://lukas411-netizen.github.io/up-to-no-good/jumper/ |
| Source | https://github.com/lukas411-netizen/girls-jumper |
| Saved original, source and build | `source.tar.gz` and `playable.tar.gz` in `/mnt/project-files/jumper-original/` (The Thirteenth Hour) |
| The live copy's files | public repo `lukas411-netizen/up-to-no-good`, folder `jumper/` (built files only) |
| Dad's version, to play | https://lukas411-netizen.github.io/couch-world/ |
| Dad's version, source | public repo `lukas411-netizen/couch-world`, branch `main` |

Treat the saved original and the `/jumper/` link as frozen. Work on a copy. The house game no longer opens this jumper from its couch, but the `up-to-no-good` site root still serves the same build. Leave that alone too.

## 4. Building it

```
npm ci
npm run build                      # no VITE_ settings
npx vite preview --port 4173       # then open /keira.html
```

The game page is `dist/keira.html`; publish it as `index.html` beside `dist/assets/`. The source's own `index.html` is the older Bob game, so don't publish that one by mistake.

Checked 2026-12-29: a clean install builds every file identical to the saved build, the type check passes, and the `/jumper/` page (run locally from the repo's files) starts and plays with no page errors.

- **Main files:** `src/main.ts` (play), `world.ts` (what appears where), `couch.ts` (seats, finds, zones), `cast.ts` (the girls' moves), `keira.html` (screens and styling).
- **Testing extras:** `?autopilot` plays itself, `?test` adds test starts to the settings card (nothing from a test climb is kept), `?intro` shows the opening story, `?companion=george` or `?companion=owl` brings a pet. Scripts are in `tools/couch-round/`. `sweep.cjs` checks that every seat can be reached.
- **Publishing:** `.github/workflows/pages.yml` in `couch-world` is a working pattern. Take out its `VITE_SOLO` setting and its extra pages.
- **Some notes inside the source are old.** `PIPELINE.md` describes the Bob game, and `README_STAGING.md` describes releasing alongside the house. Use their technical detail, not their release steps.

## 5. Saves: read before publishing anything

Every page on `lukas411-netizen.github.io` shares one browser storage, **even across different repos**. The jumper's source uses the house game's own save names (`kmhouse.v1`, `keiramila.save.v1`). **Published as it is, a fresh build would read and write the family's real house save.**

The `/jumper/` link avoids this with a small script at the top of its page that puts `jumper.` in front of every save name. **The game does not use that script yet.** A copy is in `save-script.html` in this repo.

- **First change to make:** paste it into `keira.html`, right after the `theme-color` line, before any test link goes up.
- Keep the `jumper.` prefix. Best climbs and Book pages then carry over on the same device and browser.
- On its first visit it copies the best climb and Book from the old names once. It never writes back. Tested with a made-up house save, which was unchanged after a climb.
- Never rename or wipe a save name once people are playing.
- Don't use `VITE_STAGE` or `VITE_STORE`. Both belong to the house game's test and store builds.
- **For a store app, do it differently.** `src/app.ts` keeps a backup of the saves and, from reading the code, the page script would confuse it. An app has its own storage, so it doesn't need the script. Test this when the time comes.

## 6. What still depends on the house game

It plays fine alone, but these parts still expect the house:

| Part | What happens on its own | Suggested fix |
|---|---|---|
| Finds | They go to a house inbox nobody opens. The end ticket still says "Waiting for you in the house". | A place in this game to keep and see them |
| Seven one-of-a-kind finds (sock, earring, guitar pick, die, jigsaw piece, remote, brass key) | Each stops appearing for good once found | Show them in that collection, then decide if they can return |
| Brass key | Meant for Bertram, a house character. Alone it is a lucky find above 300 m. | Give it a purpose or drop it |
| Opening story | About 50 seconds, only plays when arriving from the house | Play it on the first visit |
| The door at the top (1,100 m) | Visible but always shut, and the climb carries on past it | A real ending, or remove it |
| George and the owl | Only come along if adopted in the house | A way to earn them here |
| Pennies | Only a score, nothing to spend them on | Decide what they are for |
| The girls' names and looks | Falls back to Keira and Mila | Fine for family play; see section 9 |
| Story references | Harold's lamp and breath, Grandpa's keys and teeth, "the house" in find descriptions | Keep as mystery or rewrite |

`kids.ts`, `look.ts`, `store.ts`, `unpack.ts` and `app.ts` say "same file as the house's, copy changes across". That ends once this is its own game.

## 7. Luke's standing rules that apply here

**Working with him**
- He runs a heavy equipment contracting business and isn't a coder. Claude makes the technical calls, he approves the looks. Use plain words.
- He mostly works from his iPhone. Every message about a change includes a link to try it.
- Look hard at every picture before sending it: nothing floating, sunk in, or the wrong size.
- He batches his notes into one list per round. Start each round in a fresh thread, because long ones use up his plan.
- When he drops a rough idea, decide now, later or no, and tell him which.

**The game**
- Touch first. Keira plays on a touchscreen laptop, Mila on a Fire tablet. Quick checks run on phone and desktop; tablet testing waits until things come together.
- Few words, because young kids play. Pictures for status, words for dialogue and short labels.
- One tap does the thing. No "are you sure?" boxes.
- Nothing you pick up or meet puts a card over the climb.
- If a seat looks reachable, it must be reachable.
- The kick has no wait time. He found the old cooldown annoying.
- Tasteful, never cheap or childish. Strange and a bit mysterious, not scary. No rainbows, butterflies or balloons.
- Movement should look physical. The camera stays straight on.
- The girls stay their normal size. The *things* are the wrong size.
- No ads and no paying for progress.
- Fonts ship inside the game and it works offline.

## 8. What to borrow from Dad's version

Both games started from the same code and split on 1 December, so many file names still match. Dad's `main.ts` is now over three times as long (6,444 lines against 1,967), so **copy ideas and small pieces, never whole files**. The jumper also has later work of its own: the small pickup pictures and the top door.

Its `HANDOFF.md` stops at 2 December. For later work read `README_SOLO.md`, `docs/new-level.md` and the commit history. The last climber level work was 9 December, with a shared GO button on 13 December. The bug and plunger game now lives in the same repo; ignore `plunger`, `road*`, `bug*`, `story` and `suckers`.

**Worth taking first (how it feels to play)**
1. **Safe landings:** a flight always lets you go over a solid seat, you are never stranded, and just catching a seat's edge counts. (`main.ts`: `safeSeat`, `nextUp`, `edgeSave`)
2. **Steadier tilt:** gentle near level, quick on a big lean. Luke asked for both. The later "Doodle" feel became Dad's default, so let him try the two.
3. **A gentler start:** 30 to 40 jumps before the first enemy, then a slow build, never the same enemy close together. That was Luke's request. (`world.ts`)
4. **Reasons to go again:** a countdown to your best, a mark where you last fell, "just 2 m to..." on the ticket.

**Worth taking next (bigger pieces)**
5. **Levels with an ending:** one climb is one level, with a boss at the top. `levelkit.ts` keeps each level's parts together.
6. **Bosses:** the Honey-Do List and later ones are built around Dad, so take the fight structure and invent new ones for the girls. (`boss.ts`, `boss2.ts`, `boss3.ts`)
7. **The rising fondue:** hot cheese comes up from below if you dawdle. It is one small file, `flood.ts`, and Luke said it "sounds awesome".
8. **A find collection:** the Lost and Found box and jars from the early rounds would fix the first problem in section 6.

**Leave behind:** the family-hassle enemies, Dad's jokes and the living room, which are his game's identity. Also the pillow save (Luke had it removed), and don't copy its music switch-off; Luke likes the jumper's music.

## 9. Decisions for Luke, when they come up

None of these stop the first round.

- **The name.** Both climbers say "Couch World" on the title screen. One needs a new name before either goes in a store.
- **The girls' names in a store version.** He chose made-up names for Dad's version (Iris and Lulu) and no real first names for the house game's store version. The same probably applies here.
- **Free or paid.** Never settled for either climber.

## 10. Suggested first round

1. Put the save script in the source, publish a test link, and confirm it plays the same.
2. Cut the house ties a player can see: the ticket wording, a place for finds, the story on first visit.
3. Add safe landings and the tilt choice from Dad's version.
4. Send Luke the link and collect his notes before anything bigger.
