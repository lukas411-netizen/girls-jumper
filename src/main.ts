import './boot';   // first: who the two kids are, and the player's words for them (ship round 6b)
import * as purse from './purse';
import { flyTo, burst, bump } from './pickups';
import { goodPic, Good, Pic } from './coins';
import { makeBrickMan } from './lost';
import { APP, onBack, onSleep } from './app';
import * as THREE from 'three';
import { kids as madeKids, kidsMade, setPlaying, STORE } from './kids';
import { applyLook, meetBodies } from './look';
import { IntroPlayer, introSeen, markIntroSeen } from './intro';
import { COUCH_INTRO, couchIntro, makeCouchIntro } from './intro_couch';
import { TOP_M, TOP_Y, makeTopDoor } from './topdoor';
import { FT, comma, feet, ftFrom, ftText } from './feet';
import { PLAN, Weather } from './weather';
import { MEET, SPOTS } from './climb';
import { makeStatic, phaseOf, sparkArt } from './static';
import { halo, setGlow } from './glow';
import { Surprises } from './surprise';
import * as climbs from './climbs';
import { snowSample } from './snow';
import { Sharpness } from './sharp';
import { drop } from './tidy';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { Scenery } from './scenery';
import BOB_GLB from './bob_glb';
import { Bob } from './bob';
import { Kid, KEIRA, MILA, makeOwl } from './kid';
import { Pug } from './pug';
import { CastHero } from './cast';

// The birthday edition (keira.html) plays as Keira or Mila instead of Bob.
const BDAY = document.body.dataset.edition === 'bday';
import { Audio } from './audio';
import { Particles, makeSky, makeStars, makeCloud, popText, WEIRD_STAGES, cloudMat } from './fx';
import { WeirdScenery, BACK } from './weird';
import { makeCouchWall, makeFurniture, makeFindMesh, frameSlat, FINDS, zoneAt, ZONES, SPECIAL } from './couch';
const FIND_NAMES: Record<string, string> = Object.fromEntries(FINDS.map((f) => [f.id, f.name]));
import { Gaze } from './eye';
import { Book, ENTRIES as BOOK_ENTRIES, bookId } from './book';
const BOOK_TOTAL = BOOK_ENTRIES.length;
import { seeded, daySeed, checkIn, finish as finishDaily, streakNow } from './daily';
import { Level, Platform, PLAT_H, CATCH, Hazard, Power, Bolt, setWeirdPlatforms, makePeeper, makeMoth, makeSnapper, makeLantern, makePower, makePlatform, makePenny, makeGood, SNAP_CYCLE, SNAP_OPEN } from './world';
import { popKernel, SPOON_HOLD, spoonDip, COMB_STEP, Comb, homeThing, HOME_KINDS, HomeKind, makeSockWorm, makeLolly, makeBall, makeTeeth, makeComb, makeKeys, makeThing } from './stuff';
import { SKINS, ALL_PALETTES } from './palettes';
import { load as loadSave, store, sendPennies, K, STAGE } from './save';
import { fontsReady } from './fonts';

// ---------------------------------------------------------------- tuning
const G = 32;            // gravity
const BOUNCE = 15.5;     // normal bounce speed  (apex ≈ 3.75 up)
const BOOST = 12.5;      // rocket boost kick    (≈ +2.4 up)
const PERFECT_BONUS = 2.5;
const SPRING = 26;       // spring pad
const WARM = 9;          // how fast a puff of warm air carries her up
const BUNNY = 31;        // a dust bunny: springier than a spring (apex about 15 up)
const POP = 18.6;        // a popcorn kernel going off under her
const FLING = 24.5;      // the spoon catapult (apex about 9.4 up)
const COMB_RUN = 9;      // how fast she runs up the comb's teeth
const STEER_MAX = 10;
/** snow: how much of her grip on the steering (10) the deepest snow takes, until her next landing */
const ICE = 6.2;
/** degrees of lean past the 2 degree rest zone that give full speed sideways. Was 14 (16 degrees in all); playthrough round 1 made it 8
 *  (about 10 degrees), because Keira, used to Doodle Jump, found side to side too slow on the phone */
const TILT_FULL = 8;
const DIVE_TIME = BDAY ? 2.7 : 2.1;   // the "into the screen" super jump (Couch World: the warm breath, rare and giant)
const DIVE_RISE = BDAY ? 40 : 26;
const MAGNET_TIME = 8;
const RUSH_TIME = 2.6;  // being carried: a rocket in Jet Set Go, a lost thing going home in Couch World
const RUSH_SPEED = 20;
const HOME_TIME = 1.6;  // how long a lost thing going home carries her (about 64 m)
const METERS = 2;        // world units → metres (shown as feet: feet.ts)

// ---------------------------------------------------------------- renderer & scene
const canvas = document.getElementById('c') as HTMLCanvasElement;
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
const sharp = new Sharpness(Math.min(window.devicePixelRatio, 1.75), (r) => renderer.setPixelRatio(r));
renderer.setPixelRatio(sharp.ratio);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.0;

const scene = new THREE.Scene();
const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;

// Play camera: pulled well back (Doodle Jump style), narrow lens so it looks flat and calm.
const FOV = 42, CAM_DIST = 23.5;
const camera = new THREE.PerspectiveCamera(FOV, 1, 0.1, 600);
// inside the couch the 'sky' is just the dim haze between the cushions; it sets the fog colour
const COUCH_STAGES = [
  { h: 0,    top: '#2a1a26', mid: '#3a2632', bot: '#4a3020' },
  { h: 300,  top: '#1e1222', mid: '#2e1c30', bot: '#2a2030' },
  { h: 700,  top: '#120a16', mid: '#1e1222', bot: '#2a1424' },
  { h: 1200, top: '#06030a', mid: '#0e0812', bot: '#180a14' },
];
void WEIRD_STAGES;
const sky = makeSky(BDAY ? COUCH_STAGES : undefined);
scene.add(sky.mesh);
const stars = makeStars();
scene.add(stars);
if (BDAY) stars.visible = false;
const couchWall = BDAY ? makeCouchWall() : null;
if (couchWall) scene.add(couchWall.wall);

const hemi = new THREE.HemisphereLight(0xe4f0ff, 0xf2e6e0, 1.3);
scene.add(hemi);
const sun = new THREE.DirectionalLight(0xfff1d6, 2.6);
sun.position.set(4, 8, 9);
scene.add(sun, sun.target);
const rim = new THREE.DirectionalLight(0xdbeeff, 1.1);
rim.position.set(-6, 3, -6);
scene.add(rim, rim.target);
for (const l of [hemi, sun, rim]) l.layers.enableAll();

// The players draw in a second pass over everything else, so platforms, enemies and
// scenery never hide them (they used to slip behind tiles mid-jump).
const HERO_LAYER = 1;
let surprise: Surprises | null = null;
function onHeroLayer(o: THREE.Object3D) {
  o.traverse((c) => { if ((c as THREE.Light).isLight) c.layers.enableAll(); else c.layers.set(HERO_LAYER); });
}
function draw() {
  camera.layers.set(0);
  renderer.toneMappingExposure = surprise?.world ?? 1;
  renderer.render(scene, camera);
  renderer.toneMappingExposure = surprise?.hero ?? 1;
  const bg = scene.background; scene.background = null;
  renderer.autoClear = false;
  renderer.clearDepth();
  camera.layers.set(HERO_LAYER);
  scene.matrixWorldAutoUpdate = false;   // nothing has moved since the first pass
  renderer.render(scene, camera);
  scene.matrixWorldAutoUpdate = true;
  renderer.autoClear = true; scene.background = bg; renderer.toneMappingExposure = 1;
  camera.layers.set(0);
}

// glow: anything bright (rocket flames, jelly cores, stars, trims) blooms
const useBloom = new URLSearchParams(location.search).has('bloom'); // off: washed the scene out; revisit with selective bloom
const composer = new EffectComposer(renderer);
composer.addPass(new RenderPass(scene, camera));
const bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), 0.35, 0.3, 1.6);
composer.addPass(bloom);
composer.addPass(new OutputPass());

const scenery = BDAY ? new WeirdScenery(scene) : new Scenery(scene);
if (BDAY) {
  // Up to No Good: moonlight, cool fog, dim violet clouds, stone platforms, mysterious music
  // inside the couch: warm lamplight leaking down through the cushions, a cool eerie rim
  hemi.color.set(0xe8c8b0); hemi.groundColor.set(0x2a1828); hemi.intensity = 1.2;
  sun.color.set(0xffd2a0); sun.intensity = 2.3;
  rim.color.set(0x7fd6c4); rim.intensity = 1.3;
  scene.fog = new THREE.Fog(0x3a2632, 24, 80);
  cloudMat.color.set(0x52546e); cloudMat.sheenColor.set(0x9fb0d8); cloudMat.emissive.set(0x1c2244); cloudMat.emissiveIntensity = 0.35;
  setWeirdPlatforms();
}

const particles = new Particles();
scene.add(particles.mesh);

const audio = new Audio();
if (BDAY) audio.style = 'weird';
const save = loadSave();
const params = new URLSearchParams(location.search);
if (params.has('bolts')) { save.bolts = Math.max(save.bolts, parseInt(params.get('bolts')!) || 0); store(save); }
const autopilot = params.has('autopilot');
audio.muted = save.muted;

// ---------------------------------------------------------------- DOM
const $ = (id: string) => document.getElementById(id)!;
const ui = {
  loading: $('loading'), title: $('title'), menu: $('menu'), hud: $('hud'), over: $('over'),
  skins: $('skins'), pops: $('pops'), flash: $('flash'), pause: $('paused'),
  height: $('height'), hudBolts: $('hudBolts'), boostPip: $('boostPip'), wallet: $('walletN'),
  overScore: $('overScore'), overBest: $('overBest'), overBolts: $('overBolts'), newBest: $('newBest'),
  skinGrid: $('skinGrid'), skinName: $('skinName'), skinAction: $('skinAction') as HTMLButtonElement,
  skinBuy: $('skinBuy') as HTMLButtonElement, toast: $('toast'), soundBtn: $('soundBtn'), hint: $('hint'),
};

// ---------------------------------------------------------------- world objects
type Hero = Bob | Kid | Pug | CastHero;
type Buddy = Kid | Pug | CastHero;
let bob!: Hero;
let kids: Buddy[] = [];        // the playable pair: Keira and Mila
let pug!: Buddy;               // George, now a companion you adopt in the house
// Keira left, Mila right; a companion naps or perches in front
const TITLE_X = [-0.5, 0.55];
const TITLE_Z = [0, 0];
const TITLE_Y = [0, 0];
const PUG_TITLE = new THREE.Vector3(-0.02, 0.04, 0.42);
// Companions come from the house (kmhouse.v1.companion); ?companion= overrides for testing
type CompanionId = 'george' | 'owl' | null;
function readCompanion(): CompanionId {
  const q = new URLSearchParams(location.search).get('companion');
  if (q === 'george' || q === 'owl') return q;
  if (q === 'none') return null;
  try { const h = JSON.parse(localStorage.getItem(K('kmhouse.v1')) || 'null'); if (h && (h.companion === 'george' || h.companion === 'owl')) return h.companion; } catch { /* no house save */ }
  return null;
}
let companion: CompanionId = null;
let pugCharge = 1;                          // George's ground pound, once per landing
const owlFetch = { target: null as null | Bolt, cd: 1 };
const FROM_HOUSE = new URLSearchParams(location.search).get('from') === 'house';
// Ship round 6c (S11): sound and music are switched in ONE place, the Settings page of the house notebook. Coming from the
// house, Couch World follows those two switches and shows no speaker button of its own. Opened on its own it keeps the button.
if (FROM_HOUSE) {
  try { audio.sfxOff = localStorage.getItem('kmhouse.sound.off') === '1'; audio.musicOff = localStorage.getItem('kmhouse.music.off') === '1'; } catch { /* private mode */ }
  audio.muted = false; ui.soundBtn.style.display = 'none';   // the saved speaker setting is left exactly as it was, for when the game is opened on its own
}
// the way home. A test copy of the house can name itself (a plain relative folder only); otherwise it is the real house
const HOUSE_URL = (() => { const b = new URLSearchParams(location.search).get('back') || ''; return /^\.\.?\/[\w-]+\/$/.test(b) ? b : STORE ? (import.meta as any).env?.VITE_HOUSE || '../store-next/' : STAGE ? '../house-next/' : 'house/'; })();
// a store game has no kids until the maker in the house has been through: nobody to play here yet, so go there
if (STORE && BDAY && !kidsMade()) location.replace(HOUSE_URL);
const owl = makeOwl();
const bubble = new THREE.Mesh(new THREE.SphereGeometry(0.95, 32, 20),
  new THREE.MeshPhysicalMaterial({ color: 0xff7fc8, transparent: true, opacity: 0.35, roughness: 0.05, clearcoat: 1, depthWrite: false }));
bubble.visible = false;
const spellRing = new THREE.Mesh(new THREE.TorusGeometry(1, 0.035, 8, 48),
  new THREE.MeshBasicMaterial({ color: 0xfff1c8, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false }));
let spellT = 0;
const isMila = () => BDAY && bob === kids[1];
const isKeira = () => BDAY && bob === kids[0];
let zzzT = 0;
let landT = 9, landTop = 0, landD = 0;   // a beat of contact with the cushion before she springs off (drawn, not simulated)
let pound = false;          // George's ground pound is underway
// Held for a moment by one of the lost things: sitting in the spoon's bowl before it flings, or running up the comb.
let hold: null | { kind: 'spoon'; t: number; p: Platform } | { kind: 'comb'; t: number; c: Comb; n: number } = null;
let slip = 0;               // how snowy the seat she last bounced off was, 0 to 1
let justLanded = false;     // she touched down this very step
let gum = false, stuck = 0; // the fuzzy lollipop: a weak next bounce, and slow feet for a moment
let chan = 4;               // what the old remote is showing
let met = new Set<string>();   // lost things already noted in the Book this run
// A lost thing going home, while she is hanging on to it (and for a moment after, as it carries on without her).
const rides = {} as Record<HomeKind, THREE.Group>;
const ride = { m: null as THREE.Group | null, free: false, vy: 0 };
const handA = new THREE.Vector3(), handB = new THREE.Vector3();
function startRide(kind: HomeKind) {
  if (ride.m) ride.m.visible = false;
  const m = rides[kind]; if (!m) return;
  ride.m = m; ride.free = false; m.visible = true; m.rotation.set(0, 0, 0); m.scale.setScalar(0.62); m.position.set(B.x, B.y + 1.9, 0.05);
}
function endRide() { if (ride.m && !ride.free) { ride.free = true; ride.vy = RUSH_SPEED + 3; } }
function stopRide() { if (ride.m) ride.m.visible = false; ride.m = null; for (const k of kids) (k as any).hang = 0; }
function updateRide(dt: number) {
  const m = ride.m; if (!m) return;
  if (ride.free) {
    // she has let go: it carries on up and out of sight. Somebody is waiting for it.
    ride.vy += 26 * dt; m.position.y += ride.vy * dt; m.rotation.z += dt * 0.5 * Math.sign(m.rotation.z || 1);
    if (m.position.y > camY + halfH + 4) { m.visible = false; ride.m = null; }
    return;
  }
  let hx = B.x, hy = B.y + 1.95;
  const nd = (bob as any).nodes as Record<string, THREE.Object3D> | undefined;
  if (nd?.Hand_L && nd?.Hand_R) { bob.root.updateMatrixWorld(true); nd.Hand_L.getWorldPosition(handA); nd.Hand_R.getWorldPosition(handB); hx = (handA.x + handB.x) / 2; hy = (handA.y + handB.y) / 2 + 0.07; }
  m.scale.setScalar(Math.min(1.3, m.scale.x + dt * 6));
  m.position.set(hx, hy, B.z + 0.05);
  m.rotation.z = -bob.lean * 0.2 + Math.sin(time * 4.1) * 0.05;
  m.rotation.y = Math.sin(time * 2.3) * 0.25;
}
// The power move: a tap throws it (Keira's spin kick, Mila's flying punch). Anything inside its
// reach while it is out is knocked flying, from any side.
const KICK_CD = 0.34, KICK_TIME = 0.24, KICK_R = 1.7;   // KICK_CD is only the length of the move itself: no waiting between kicks
let kickCD = 0, kickT = 0, kickHits = 0;
// Close call combo: skim past creatures without touching them to build a penny multiplier
let combo = 0, comboT = 0, bestCombo = 0;
const COMBO_TIME = 3.5;
const mult = () => (BDAY ? 1 + combo : 1);
function refill() { B.boostReady = true; if (BDAY) pugCharge = 1; }
function kick() {
  if (state !== 'play' || paused || kickCD > 0 || B.rush > 0 || hold) return;
  kickCD = KICK_CD; kickT = KICK_TIME; kickHits = 0;
  const dir = Math.abs(B.vx) > 0.4 ? Math.sign(B.vx) : cartDir; cartDir = dir;
  bob.spin = 0; B.spinV = 0; bob.play(B.vy > 0 ? 'jump' : 'fall', 0.04);   // drop any somersault: the kick starts upright
  // Keira throws her spin kick. Mila lays out flat with one fist in front, the way she arrived in the world.
  // Same rules for both: it is instant, and it clears anything inside its reach, from any side.
  const hb = bob as any;
  if (isMila() && hb.flyPunch) hb.flyPunch(dir, 0.34); else hb.spinKick?.(dir, 1, 0.34);
  spellT = 0.2; spellRing.position.set(B.x, B.y + 0.7, 0.1);
  if (isMila()) audio.punch(); else audio.swish();
  vibrate(12);
  particles.emit(B.x, B.y + 0.7, 0, 14, { color: isMila() ? [0x7fffe0, 0xffffff, 0xffe9a8] : [0xc8b4ff, 0xffffff, 0xffe9a8], speed: 6, size: 0.07, life: 0.3, spread: 2 });
  show(ui.hint, false);
  setKickUi();
}
function kickHit(h: Hazard) {
  h.alive = false; kickHits++;
  const hy = hazY(h);
  // it flies off the way it was hit
  h.fly = Math.sign(h.x - B.x || (cartDir || 1)) * 9;
  pop(isMila() ? (kickHits > 1 ? 'DOUBLE WHAM!' : 'WHAM!') : kickHits > 1 ? 'DOUBLE POW!' : 'POW!', 'boing', toScreen(h.x, hy + 0.7));
  collect(h.rare === 'golden' ? 25 : h.rare === 'ghost' ? 15 : 5, true);
  book.stomp(h); addCombo(toScreen(h.x, hy + 1.5), 'KICK');
  audio.thwack(); vibrate(35); shake = Math.max(shake, 0.3);
  particles.emit(h.x, hy, 0, 22, { color: [0xffffff, 0xffe14a, 0xff2d55], speed: 7, size: 0.12, life: 0.5 });
}
function heroIdx() { return kids.indexOf(bob as Buddy); }
const level = new Level(scene, () => playHalfW);
const weather = new Weather(scene, audio, struck);
/** lightning has come down at x. Caught in it she is knocked back like any bump: it never ends a climb by itself */
function struck(x: number, half: number) {
  shake = Math.max(shake, 0.3); vibrate(40);
  if (state !== 'play' || B.hurt > 0 || B.rush > 0 || hold || Math.abs(B.x - x) > half) return;
  B.hurt = 1.2; B.vy = Math.min(B.vy, -4); pound = false; perfectStreak = 0; lastHurt = { kind: 'lightning', rare: '', t: time };
  if (combo > 0) pop('COMBO LOST', 'zzz', toScreen(B.x, B.y + 2.4)); combo = 0; comboT = 0;
  audio.crumble(); vibrate(100); pop('ZAP!', 'boing');
  particles.emit(B.x, B.y + 0.7, 0.2, 22, { color: [0xffffff, 0xb9c0ff, 0x8f8cff], speed: 6, size: 0.08, life: 0.5 });
}
// ---- test climbs (Luke, 2026-12-29: "test things at the point they happen without having to climb that high"). Only where the
// page asks for them: the test link does (tools/test-link/make.mjs), and so does ?test. They start just below a kind of
// weather and nothing about them is kept: no best climb, coins, buttons, thread, finds or Book pages.
const TESTING = params.has('test') || !!(window as any).COUCH_TEST;
let testFt = 0;   // where the test climb started, in feet. 0: a real climb
function pretend(on: boolean) { purse.pretend(on); book.pretend(on); }
function endTest() { if (!testFt) return; testFt = 0; pretend(false); runFinds = []; }
level.weird = BDAY;
// The Eye in the Seam is Harold the Finder, looking for something very small. His lamp sweeps the climb
// now and then. He thinks anything he finds down here is lost, and he sends lost things back down.
const gaze = BDAY ? new Gaze(scene) : null;
if (BDAY) surprise = new Surprises(scene, { hemi, sun, rim }, couchWall, audio, {
  whump() {   // somebody has sat down: everything on screen jumps
    vibrate(80); for (const p of level.platforms) if (!p.broken) p.bounce = Math.max(p.bounce, 1.5);
    pop('WHUMP!', 'eye', { x: VW() / 2, y: window.innerHeight * 0.3 });
  },
  eye() { if (gaze && gaze.phase === 'idle') gaze.next = 0; },
  hush(on) { if (on) book.see('whale'); if (state === 'play' || state === 'dive') audio.setIntensity(on ? 0 : 1); if (on && gaze) gaze.next = Math.max(gaze.next, 14); },
});
type Curse = 'mirror' | 'floaty' | 'tiny' | 'rain';
const curse = { kind: '' as Curse | '', t: 0 };
const CURSE_TIME = 6;
const CURSE_NAMES: Record<Curse, string> = { mirror: 'BACKWARDS!', floaty: 'MOON GRAVITY!', tiny: 'SHRUNK!', rain: 'PENNY RAIN!' };
// Book of Weird Things and the daily tower
const book = new Book();
let runNew: string[] = [];
let runCurses: string[] = [], runBites: string[] = [];
let lastHurt = { kind: '', rare: '', t: -99 };   // what went wrong this run, for the note home
book.onNew = (e) => {
  if (state !== 'play' && state !== 'dive') return;
  runNew.push(e.id);
  if (!FIND_NAMES[e.id]) gotIt(e.id);   // a find shows its own picture as it is picked up
};
if (scenery instanceof WeirdScenery) scenery.onSpot = (id) => { if (state === 'play' || state === 'dive') book.see(id); };
let dailyRun = false;
// couch finds picked up this run; the Finds box keeps them for good (the count is in the Book's save, book.ts buildFinds)
let runFinds: string[] = [];
/** has the house's story got that far: topDoor (they found the way out at the very top from the lake side), hoursTold (Mr Nobody said why) */
function houseKnows(id: string) {
  try { const h = JSON.parse(localStorage.getItem(K('kmhouse.v1')) || 'null'); return BDAY && !STORE && Array.isArray(h?.found) && h.found.includes(id); } catch { return false; }
}
const topKnown = () => houseKnows('topDoor');
let topDoor: ReturnType<typeof makeTopDoor> | null = null, topT = 0;
const topFrom = new THREE.Vector3();
function topReady() {
  const on = topKnown() && !dailyRun;   // the daily tower goes on for ever, as it always did
  level.cap = on ? TOP_Y - 5.5 : Infinity;
  // the door is always up there in the wall (Luke 2026-12-28: a place they cannot get into yet is still there to be seen). Until it is
  // found from the lake it stays shut, set back behind the seats, and the climb goes on past it
  const there = BDAY && !STORE && !dailyRun;
  if (there && !topDoor) { topDoor = makeTopDoor(); scene.add(topDoor.group); }
  if (topDoor) { topDoor.group.visible = there; topDoor.group.position.z = on ? -0.4 : -3.2; topDoor.open(0); }
}
/** she made it: up onto the sill, the door swings open, and out into the lake */
function startTop() {
  state = 'top'; topT = 0; topFrom.set(B.x, B.y, 0); hold = null; endRide(); B.vx = 0; B.spinV = 0; bob.spin = 0;
  for (const k of kids) (k as any).hang = 0;
  show(ui.hint, false); show(ui.hud, false); if (teamEl) show(teamEl, false); if (comboEl) show(comboEl, false); if (curseEl) show(curseEl, false); if (kickEl) show(kickEl, false);
  audio.milestone(); vibrate(40); audio.setIntensity(0); recordRun(true);
}
let topVeil: HTMLElement | null = null;
function topStep(dt: number) {
  const t0 = topT; topT += dt; const ease = (x: number) => { x = THREE.MathUtils.clamp(x, 0, 1); return x * x * (3 - 2 * x); }, at = (t: number) => t0 < t && topT >= t;
  const up = THREE.MathUtils.clamp(topT / 0.95, 0, 1), go = ease((topT - 2.5) / 0.7), peak = TOP_Y + 1.6;
  // up over the edge and down onto the sill, one jump
  B.x = THREE.MathUtils.lerp(topFrom.x, 0, ease(up)); B.y = up < 0.7 ? THREE.MathUtils.lerp(topFrom.y, peak, 1 - (1 - up / 0.7) ** 2) : peak - 1.6 * ((up - 0.7) / 0.3) ** 2; B.z = 0.35 * ease(up) - 1.05 * go;
  if (up >= 1) B.y = TOP_Y + 0.06 + Math.sin(go * Math.PI) * 0.45;
  bob.idle = up >= 1 && go === 0; bob.play(up < 0.7 || go > 0 ? 'jump' : up < 1 ? 'fall' : 'idle', 0.12); bob.lean = 0; bob.twirl += ((topT > 1.15 ? Math.PI : 0) - bob.twirl) * Math.min(1, dt * 7);
  if (at(0.95)) { audio.boing(0.7); particles.emit(0, TOP_Y, 0.3, 8, { color: [0xf3d9d2, 0xffffff], speed: 1.4, size: 0.08, life: 0.4, grow: 0.8 }); }
  if (at(1.5)) audio.magic(); topDoor?.open(ease((topT - 1.45) / 0.9)); camTargetY = TOP_Y + 1.7;
  if (at(2.55)) { audio.swish(); topVeil = document.createElement('div'); topVeil.style.cssText = 'position:fixed;inset:0;z-index:60;background:#9fe0e6;opacity:0;transition:opacity .6s'; document.body.appendChild(topVeil); requestAnimationFrame(() => { if (topVeil) topVeil.style.opacity = '1'; }); }
  if (at(3.4)) location.href = HOUSE_URL + '?top=1';
}
/** Bertram's brass key: does the house want it (he has asked, and it is in no bag and not on its way home), or is it done with */
function keySync() {
  let want = false, done = false;
  try {
    const h = JSON.parse(localStorage.getItem(K('kmhouse.v1')) || 'null') || {}, f: string[] = Array.isArray(h.found) ? h.found : [];
    const held = ['keira', 'mila'].some((k) => Array.isArray(h.bags?.[k]) && h.bags[k].some((s: any) => s && (s.id === 'key' || s.id === 'mirrorKey'))) || (Array.isArray(h.inbox) && h.inbox.includes('key'));
    done = f.includes('bertramKey') || held; want = f.includes('bertram') && !done;
  } catch { /* no house save: luck only, as before */ }
  level.wantKey = want; level.keyDone = done;
  specialSync();
}
/** one-of-a-kind finds the house already has: in a bag, on the way home, or put back where it belongs. They stop
 *  turning up in the couch until they are lost again (thrown away). No house save (the store test): nothing is had. */
function specialSync() {
  const have = new Set<string>();
  try {
    const h = JSON.parse(localStorage.getItem(K('kmhouse.v1')) || 'null') || {}, f: string[] = Array.isArray(h.found) ? h.found : [];
    const ids = new Set<string>([...(Array.isArray(h.inbox) ? h.inbox : [])]);
    for (const k of ['keira', 'mila']) if (Array.isArray(h.bags?.[k])) for (const sl of h.bags[k]) if (sl && sl.id) ids.add(sl.id);
    for (const id of SPECIAL) {
      if (ids.has(id) || f.includes('home:' + id)) have.add(id);
    }
    // the odd sock is Tuppence's six-toed one: had once the house has turned it into hers, or she has it back
    if (ids.has('sock6') || f.includes('sock6') || f.includes('tupOut')) have.add('sock');
  } catch { /* no house save */ }
  for (const id of SPECIAL) if (book.has(id) || runFinds.includes(id)) have.add(id);   // already in the Finds box
  level.have = have;
}
// the start platform: a cloud in Jet Set Go, a big old sofa inside the couch
const startCloud = BDAY ? (() => { const g = new THREE.Group(); const so = makeFurniture('normal', 0, 0, 3.0, 0).group; so.position.set(0, 0.62 - 0.17, 0); g.add(so); return g; })() : makeCloud(1.15, 0.37);
scene.add(startCloud);

const bgClouds: THREE.Group[] = [];
for (let i = 0; i < (BDAY ? 0 : 16); i++) {
  const c = makeCloud(1 + Math.random() * 1.6, Math.random());
  const near = false; // foreground clouds hid the action; keep them all behind
  // foreground wisps stay out at the edges so they never hide Bob
  const x = near ? (Math.random() < 0.5 ? -1 : 1) * (5.5 + Math.random() * 2) : (Math.random() * 2 - 1) * 16;
  c.position.set(x, Math.random() * 60 - 10, near ? 3 + Math.random() : -8 - Math.random() * 30);
  if (near) c.scale.multiplyScalar(0.45);
  bgClouds.push(c);
  scene.add(c);
}

// ---------------------------------------------------------------- state
type State = 'loading' | 'intro' | 'title' | 'launch' | 'play' | 'dive' | 'over' | 'skins' | 'top';
let state: State = 'loading';
let paused = false;
const B = { float: 0, x: 0, y: 0, z: 0, vx: 0, vy: 0, steer: 0, dragDX: 0, boostReady: true, boostTrail: 0, spinV: 0, magnet: 0, rush: 0, hurt: 0 };
let perfectStreak = 0;
let wrapW = 3;
// tilt.gamma is the phone's sideways lean in degrees; tilt.zero is how it was being held
// when the run started, so steering is measured from the player's own resting pose
const tilt = { active: false, gamma: 0, zero: 0, calib: 0, sum: 0, n: 0 };
function tiltSample(deg: number) {
  tilt.gamma = deg;
  if (tilt.calib > 0) { tilt.sum += deg; tilt.n++; tilt.zero = tilt.sum / tilt.n; }
}
function tiltRecenter() { tilt.calib = 0.5; tilt.sum = 0; tilt.n = 0; tilt.zero = tilt.gamma; }
let camY = 0, camTargetY = 0, camBlend = 0, camBlendTarget = 0, shake = 0, fovKick = 0;
let runGoods: Record<Good, number> = { button: 0, thread: 0 };   // buttons and thread picked up this climb
let maxY = 0, runBolts = 0, sentBolts = 0, boltCombo = 0, boltComboT = 0, nextMilestone = 250;
let launchT = 0, diveT = 0, overT = 0;
const dive = { x0: 0, y0: 0 };
let halfH = 6, playHalfW = 2.6;
const portals: THREE.Mesh[] = [];
let time = 0;
let previewSkin = save.skin;

// ---------------------------------------------------------------- layout
// On wide screens the game lives in a phone-shaped column (see the page CSS), so sizes come from the page body.
function VW() { return document.body.clientWidth || window.innerWidth; }
function resize() {
  const w = VW(), h = window.innerHeight;
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  halfH = Math.tan(THREE.MathUtils.degToRad(FOV / 2)) * CAM_DIST;
  const visW = halfH * camera.aspect;
  wrapW = Math.min(visW + 0.4, 4.7);
  playHalfW = Math.min(visW - 0.3, 4.3);
  composer.setSize(w, h);
  composer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  bloom.resolution.set(w / 2, h / 2);
  for (const p of portals) p.visible = visW > wrapW + 0.2;
}
// side portals: only visible on wide screens where the wrap edge is on screen
for (const s of [-1, 1]) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(0.12, 40), new THREE.MeshBasicMaterial({ color: s < 0 ? 0xff3d8b : 0x2fd4ff, transparent: true, opacity: 0.75 }));
  m.userData.side = s;
  portals.push(m); scene.add(m);
}
window.addEventListener('resize', resize);
resize();

// ---------------------------------------------------------------- helpers
function toScreen(x: number, y: number, z = 0) {
  const v = new THREE.Vector3(x, y, z).project(camera);
  return { x: (v.x * 0.5 + 0.5) * VW(), y: (-v.y * 0.5 + 0.5) * window.innerHeight };
}
function pop(text: string, cls = '', at?: { x: number; y: number }) {
  const p = at ?? toScreen(B.x, B.y + 1.6, B.z);
  popText(ui.pops, text, p.x, p.y, cls);
}
function flash() { ui.flash.classList.remove('go'); void ui.flash.offsetWidth; ui.flash.classList.add('go'); }
// Something new or something picked up (Luke 2026-12-27: the cards got in the way of the climb). No words in the middle of
// the screen: its picture hops to the left edge, under the pause button, and is gone in a moment. The names wait on the
// end-of-climb receipt, and what to do about a creature is on its page in the Book.
const GOT_MAX = 3, gotSlots: (HTMLElement | null)[] = [null, null, null];
function gotIt(id: string, from?: { x: number; y: number }) {
  const src = book.pic(id); if (!src) return;
  let i = gotSlots.indexOf(null);
  if (i < 0) { if (!from) return; i = GOT_MAX - 1; gotSlots[i]!.remove(); }   // full: a find takes the last place, a sighting waits for the receipt
  const el = document.createElement('div'); el.className = 'got' + (from ? ' find' : '') + (SPECIAL.includes(id) ? ' special' : '');
  el.style.setProperty('--slot', String(i));
  const im = document.createElement('img'); im.src = src; im.alt = ''; el.appendChild(im);
  ui.pops.appendChild(el); gotSlots[i] = el;
  if (from) {
    const b = el.getBoundingClientRect(), o = ui.pops.getBoundingClientRect(), dx = from.x - (b.left - o.left + b.width / 2), dy = from.y - (b.top - o.top + b.height / 2);
    el.animate([{ transform: `translate(${dx}px,${dy}px) scale(1.15)` }, { transform: `translate(${dx * 0.55}px,${dy * 0.55 - 40}px) scale(1.1)`, offset: 0.45 }, { transform: 'none' }], { duration: 480, easing: 'ease-in-out' });
  }
  const gone = () => { el.remove(); if (gotSlots[i] === el) gotSlots[i] = null; };
  setTimeout(() => el.classList.add('out'), SPECIAL.includes(id) ? 2600 : from ? 1700 : 1200);
  setTimeout(gone, SPECIAL.includes(id) ? 2900 : from ? 2000 : 1500);
}
function gotClear() { for (let i = 0; i < GOT_MAX; i++) { gotSlots[i]?.remove(); gotSlots[i] = null; } }
let toastT = 0;
function toast(msg: string, kicker = '', ms = 2200) {
  ui.toast.textContent = '';
  if (kicker) { const b = document.createElement('b'); b.textContent = kicker; ui.toast.appendChild(b); }
  ui.toast.appendChild(document.createTextNode(msg));
  ui.toast.classList.add('show');
  clearTimeout(toastT); toastT = window.setTimeout(() => ui.toast.classList.remove('show'), ms);
}
// the first time you meet something, one line on what to do about it
const TIPS: Record<string, string> = {
  peeper: 'Bounce on its head, or kick it.', moth: 'Bounce on it, or kick it away.',
  flytrap: 'Bounce on it when it is zipped shut. Or kick it.', brick: 'He marches along his seat. Kick him off it.',
  crumb: 'Bounce on it, or kick it.', crayon: 'He zigzags. Time your kick.', lantern: 'Grab the glowing lure for pennies. Dodge the fish.',
  golden: 'Catch it for 25 pennies!', ghost: 'Catch it for 15 pennies!', eye: 'Keep moving! He sends lost things back down.',
  sockworm: 'Slow and woolly. Bounce on it, or kick it.', lolly: 'Sticky! Kick it off the seat, or keep off it.', ball: 'It rolls from wall to wall. Bounce on it, or kick it.',
  teeth: 'They hop and chatter. Bounce on them, or kick them.', bunny: 'The friendly kind. Land on it for a huge boing.', home: 'Somebody is looking for it. Grab on and up you go.',
  breath: 'Step into the warm air and it lifts you.', kernel: 'One bounce and it pops.', fork: 'Bounce on the far end to go higher.', spoon: 'Land in the bowl and hold on.',
  comb: 'Touch it and {A:she/he} runs up the teeth.', carkeys: 'Not yet. They are not ready to come home.', overdue: 'Too far back to reach. It will come home when it is time.',
  oldremote: 'Every landing changes the channel.', king: 'It slides. Time your landing.', puff: 'It only holds you once.', tvdinner: 'Still warm. A good wide place to land.',
};
// the same tips, in the words of whoever is playing: Keira kicks, Mila punches
function tip(id: string) { return TIPS[id]; }   // playthrough round 4: Mila kicks too now (a sideways somersault kick)
const moveWord = () => 'kick';
/** the counters: what she has altogether, on the start screen and in the climb */
const chips: Record<purse.Kind, HTMLElement> = { coins: $('chipCoins'), button: $('chipButton'), thread: $('chipThread') };
for (const [k, p] of [['coin', 'p1'], ['button', 'button'], ['thread', 'thread']] as const) document.documentElement.style.setProperty(`--pic-${k}`, `url(${goodPic(p)})`);
function setPurse() { const p = purse.have(); for (const k of purse.KINDS) document.querySelector(`#purse [data-k=${k}]`)!.textContent = String(p[k]); }
function setWallet() { ui.wallet.textContent = String(save.bolts); }
function show(el: HTMLElement, on: boolean) { el.classList.toggle('hidden', !on); }
function vibrate(ms: number) { try { navigator.vibrate?.(ms); } catch { /* not supported */ } }

// ---------------------------------------------------------------- run control
function toTitle() {
  endTest();
  state = 'title';
  keySync(); topReady(); level.reset(1.2);
  particles.clear();
  B.x = 0; B.y = 0; B.z = 0; B.vx = 0; B.vy = 0; B.steer = 0; B.magnet = 0; B.rush = 0; B.hurt = 0;
  scenery.reset();
  camY = camTargetY = 3.5;
  camBlendTarget = 0;
  startCloud.position.set(0, -0.62, 0); startCloud.visible = true; startCloud.scale.setScalar(BDAY ? 1 : 1.15);
  bob.idle = true; bob.spin = 0; bob.twirl = 0; bob.lean = 0; bob.play('idle', 0.3);
  bob.setPalette(save.skin);
  if (BDAY) {
    companion = readCompanion();
    for (const [i, k] of kids.entries()) { k.root.visible = true; k.spin = 0; k.twirl = 0; k.lean = 0; k.play('idle'); k.root.position.set(TITLE_X[i], TITLE_Y[i], TITLE_Z[i]); }
    pug.root.visible = companion === 'george'; pug.spin = 0; pug.lean = 0; pug.thrust = 0; pug.idle = true; pug.play('idle'); pug.root.position.copy(PUG_TITLE);
    pug.root.scale.setScalar(pug instanceof Pug ? 0.72 : 1);
    owlFetch.target = null;
    setHouseUi();
  }
  B.float = 0; bubble.visible = false; pound = false; combo = 0; comboT = 0;
  hold = null; gum = false; stuck = 0; stopRide();
  gaze?.reset(); curse.kind = ''; curse.t = 0; document.body.classList.remove('stare');
  for (const k of kids) k.root.scale.setScalar(1);
  if (teamEl) show(teamEl, false); if (comboEl) show(comboEl, false); if (curseEl) show(curseEl, false); if (kickEl) show(kickEl, false);
  show(ui.title, true); show(ui.menu, true); show(ui.hud, false); show(ui.over, false); show(ui.skins, false);
  ui.title.classList.remove('out');
  show($('wallet'), !BDAY);
  setWallet(); setPurse();
  if (BDAY) setDailyLabel();
  audio.setIntensity(0);
}

// Tilt steering. Phones report tilt through deviceorientation; some browsers only send
// devicemotion, so that is a fallback. Inside an embedded preview the browser may block
// both, in which case we say so once and drag steering takes over.
let tiltSource: 'none' | 'orientation' | 'motion' = 'none';
function screenAngle() { return (screen.orientation?.angle ?? (window as any).orientation ?? 0) as number; }
function enableTilt() {
  const DOE = (window as any).DeviceOrientationEvent;
  const DME = (window as any).DeviceMotionEvent;
  if (!DOE && !DME) return;
  const onOrient = (e: DeviceOrientationEvent) => {
    if (e.gamma === null || e.gamma === undefined) return;
    tiltSource = 'orientation'; tilt.active = true;
    // Sideways lean worked out from gravity, not the raw gamma angle: raw gamma flips by
    // 180 degrees when the phone goes past vertical (lying back with it overhead), which
    // sent the player shooting off to one side.
    const be = THREE.MathUtils.degToRad(e.beta ?? 0), ga = THREE.MathUtils.degToRad(e.gamma);
    const ang = screenAngle();
    const side = ang === 90 ? Math.sin(be) : ang === -90 || ang === 270 ? -Math.sin(be) : Math.cos(be) * Math.sin(ga);
    tiltSample(THREE.MathUtils.radToDeg(Math.asin(THREE.MathUtils.clamp(side, -1, 1))));
  };
  const onMotion = (e: DeviceMotionEvent) => {
    if (tiltSource === 'orientation') return;
    const a = e.accelerationIncludingGravity;
    if (!a || a.x === null || a.y === null) return;
    tiltSource = 'motion'; tilt.active = true;
    const ang = screenAngle();
    const side = ang === 90 ? a.y! : ang === -90 || ang === 270 ? -a.y! : -a.x!;
    tiltSample(THREE.MathUtils.radToDeg(Math.asin(THREE.MathUtils.clamp(side / 9.81, -1, 1))));
  };
  const listen = () => {
    if (DOE) window.addEventListener('deviceorientation', onOrient);
    if (DME) window.addEventListener('devicemotion', onMotion);
  };
  const asks: Promise<string>[] = [];
  if (DOE && typeof DOE.requestPermission === 'function') asks.push(DOE.requestPermission().catch(() => 'denied'));
  if (DME && typeof DME.requestPermission === 'function') asks.push(DME.requestPermission().catch(() => 'denied'));
  Promise.all(asks).then((r) => { if (!r.length || r.includes('granted')) listen(); });
  // touch devices only: if nothing arrives, tell the player to drag instead
  if (matchMedia('(pointer: coarse)').matches) setTimeout(() => {
    if (!tilt.active) {
      toast('No tilt here. Drag to steer.');
      if (state === 'play') ui.hint.textContent = `Drag to steer · Tap to ${moveWord()}`;
    }
  }, 1800);
}
let tiltAsked = false;

function play(who?: number, daily?: boolean, from = state === 'over' ? testFt : 0) {
  if (daily !== undefined) dailyRun = daily;
  if (BDAY) {
    if (who === undefined) who = kids.indexOf(bob as Buddy);
    bob = kids[who];
    kids.forEach((k, i) => { k.root.visible = i === who; (k as any).soft = false; (k as any).crouchOv = null; k.spin = 0; });
    (kids[1] as Kid).splits = false; (pug as Pug).napping = false;
    if (pug instanceof Pug) pug.root.scale.setScalar(0.8);
  }
  if (!tiltAsked) { tiltAsked = true; enableTilt(); }
  audio.unlock();
  audio.startMusic(1);
  audio.setIntensity(1);
  audio.click();
  if (state === 'over') { toTitle(); if (BDAY) for (const k of kids) k.root.visible = k === bob; }   // the start screen shows both girls; the climb only hers
  testFt = from; if (from) pretend(true);
  state = 'launch'; sharp.rest();
  launchT = 0;
  tiltRecenter();
  if (BDAY) { B.x = bob.root.position.x; B.z = 0; }
  ui.title.classList.add('out');
  show(ui.menu, false);
  show(ui.over, false);
  maxY = 0; runBolts = 0; runGoods = { button: 0, thread: 0 }; sentBolts = 0; nextMilestone = 250; perfectStreak = 0;
  gotClear(); runFinds = []; runNew = []; runCurses = []; runBites = []; lastHurt = { kind: '', rare: '', t: -99 };
  refill(); combo = 0; comboT = 0; bestCombo = 0; pound = false; kickCD = 0; kickT = 0;
  hold = null; gum = false; stuck = 0; strand = 0; edgeDX = 0; chan = 4; met = new Set(); stopRide();
  gaze?.reset(); curse.kind = ''; curse.t = 0;
  setTeamUi();
  // platforms spring into existence, bottom to top. The daily tower is built from the date.
  level.rand = BDAY && dailyRun ? seeded(daySeed()) : Math.random;
  if (BDAY && dailyRun) { const c = checkIn(); if (c.grew && c.streak > 1) setTimeout(() => toast(`Daily tower: ${c.streak} day streak!`), 900); }
  weather.reset(); surprise?.reset(from); slip = 0; keySync(); level.reset(1.2); tapeMarks();
  if (from) startAt(from / FT / METERS);
  level.fill(camY + 30);
  level.platforms.forEach((p, i) => { p.group.scale.setScalar(0.001); (p as any).born = -0.04 * i; });
  level.bolts.forEach((b) => b.m.scale.setScalar(0.001));
  ui.hint.textContent = BDAY ? (tilt.active || matchMedia('(pointer: coarse)').matches ? `Tilt to steer · Tap to ${moveWord()}` : `Arrows to steer · Space to ${moveWord()}`) : tilt.active ? 'Tilt to steer · Tap to fire your rocket boots' : (matchMedia('(pointer: coarse)').matches ? 'Tilt or drag to steer · Tap to fire your rocket boots' : 'Arrows to steer · Space to fire your rocket boots');
  let runs = 0; try { runs = Number(localStorage.getItem(K('ung_runs')) || 0); if (!from) localStorage.setItem(K('ung_runs'), String(runs + 1)); } catch { /* storage blocked */ }
  show(ui.hint, save.best < 40 || (BDAY && runs < 4));
}

/** a test climb begins up there: already in play, over a wide seat */
function startAt(y: number) {
  launchT = 1; camBlend = 1; camY = y; camTargetY = y + 2.6; startCloud.visible = false;
  B.x = 0; B.y = maxY = y; nextMilestone = (Math.floor(y * METERS * FT / 250) + 1) * 250;
  level.reset(y); level.add('normal', 0, y - 0.6, 2.6);
}

function boost() {
  if (BDAY) return kick();   // Couch World has no rocket boots: a tap is her power move
  if (state !== 'play' || !B.boostReady || B.rush > 0) return;
  const perfect = Math.abs(B.vy) < 3.2;
  B.boostReady = false;
  B.vy = Math.max(B.vy, 0) * 0.3 + BOOST + (perfect ? PERFECT_BONUS : 0);
  B.boostTrail = 0.45;
  bob.thrust = 1.2;
  level.target.flame = 0.4;   // moths notice the flame
  bob.play('boost', 0.08);
  bob.kick(-6);
  shake = Math.max(shake, 0.18);
  audio.boost(perfect);
  vibrate(perfect ? 30 : 15);
  particles.emit(B.x, B.y, 0, 18, { color: [0xffffff, 0xffe0f0, 0xd8f4ff], speed: 4, up: -2, size: 0.2, life: 0.6, grow: 1.5 });
  if (perfect) {
    perfectStreak++;
    pop(perfectStreak > 1 ? `PERFECT x${perfectStreak}!` : 'PERFECT!', 'perfect');
    collect(2 + perfectStreak, true);
    if (perfectStreak >= 3) { shake = 0.3; flash(); }
  } else { perfectStreak = 0; pop('BOOST!', 'boost'); }
  show(ui.hint, false);
}

// a coin picked up: a penny chinks, silver rings and says what it was worth
function pickCoin(b: Bolt, quiet = false) {
  const at = toScreen(b.x, b.y);
  if (b.good) return pickGood(b.good, at, b, quiet);
  if (b.v > 1) {
    collect(b.v, true, at, b.v === 25 ? 'p25' : 'p10'); if (!quiet) audio.silver(b.v);
    pop('+' + b.v * mult(), 'plus', toScreen(b.x, b.y + 0.6));
    particles.emit(b.x, b.y, 0, b.v >= 25 ? 16 : 10, { color: [0xdde3ec, 0xffffff, 0xbfefff], speed: 5, size: 0.09, life: 0.5 });
  } else {
    collect(1, quiet, at);
    particles.emit(b.x, b.y, 0, 8, { color: [0xe08a4f, 0xffd2a8, 0xffffff], speed: 4, size: 0.08, life: 0.4 });
  }
}
/** coins earned: kept at once, and one flies from where they came from (her, unless told) to the counter */
function collect(n: number, silent = false, from?: { x: number; y: number }, pic: Pic = 'p1') {
  const got = n * mult();
  runBolts += got;
  if (BDAY) { purse.add('coins', got); send('coins', got, from ?? toScreen(B.x, B.y + 0.8), pic); }
  if (!silent) { audio.coin(boltCombo); boltCombo++; boltComboT = 0.6; }
}

/** a button or a spool of thread: the bigger show, as in Dad's version (a chime, a ring and glints, a spin, then into the counter) */
function pickGood(k: Good, at: { x: number; y: number }, b: { x: number; y: number }, quiet = false) {
  runGoods[k]++; purse.add(k, 1);
  if (k === 'button') { book.see('button'); if (!quiet) audio.button(runGoods.button - 1); } else if (!quiet) audio.spool(runGoods.thread - 1);
  vibrate(15);
  burst(ui.pops, at.x, at.y, k);
  particles.emit(b.x, b.y, 0, 12, { color: k === 'button' ? [0xe04a36, 0xfff4d6] : [0x4a9ade, 0xfff4d6], speed: 4, size: 0.08, life: 0.45 });
  send(k, 1, at, k);
}
// what is still on its way to a counter: the counter only goes up when it lands
const inAir: Record<purse.Kind, number> = { coins: 0, button: 0, thread: 0 };
function send(k: purse.Kind, n: number, from: { x: number; y: number }, pic: Pic) {
  inAir[k] += n;
  flyTo(ui.pops, from, chips[k], goodPic(pic), k !== 'coins', () => {
    inAir[k] -= n;
    if (state !== 'play' && state !== 'dive') return;
    bump(chips[k]); if (k === 'coins') audio.drop(); else audio.till();
  });
}

function groundPound() {
  // George's companion move: he grabs on and you both drop like a sack of potatoes.
  // Whatever you land on gives a huge bounce, and anything in the way is flattened.
  if (!BDAY || companion !== 'george' || state !== 'play' || pugCharge <= 0 || B.rush > 0) return;
  pugCharge = 0; setTeamUi();
  zzzT = 0;
  pound = true;
  B.vy = -24; B.float = 0;
  bob.play('fall', 0.05); bob.kick(-6);
  pop('GROUND POUND!', 'boost');
  audio.whoosh(); vibrate(20);
}

function addCombo(at: { x: number; y: number }, label: string) {
  combo = Math.min(combo + 1, 9); comboT = COMBO_TIME; bestCombo = Math.max(bestCombo, combo);
  pop(`${label} x${mult()}`, 'combo', { x: at.x, y: at.y - (combo % 3) * 30 });
  audio.coin(combo + 2);
}

const eyeAt = new THREE.Vector3();
function updateGaze(dt: number) {
  if (!gaze) return;
  const active = state === 'play' && maxY * METERS * FT >= SPOTS.eye;   // it first opens there; after that, by chance
  const ws = scenery instanceof WeirdScenery ? scenery : null;
  if (ws) ws.eye.getWorldPosition(eyeAt); else eyeAt.set(0, camY + halfH, -20);
  const ev = gaze.update(dt, active, eyeAt, B.x, B.y + 0.7, time, maxY * METERS);
  if (ev === 'open') {
    audio.rip(); book.see('eye'); vibrate(40); shake = Math.max(shake, 0.25);
    pop('RRRIP!', 'eye', { x: VW() / 2, y: window.innerHeight * 0.2 });
  }
  if (ev === 'lock') audio.lampAim();
  if (ev === 'fire') {
    // his lamp lands where she was. It does not hurt anything: it is warm, and it sends whatever it finds back down.
    audio.lamp(); shake = Math.max(shake, 0.22);
    particles.emit(gaze.tx, gaze.ty, 0, 22, { color: [0xffd9a0, 0xfff3d0, 0xffffff], speed: 3.5, up: -2.5, size: 0.1, life: 0.7 });
    if (state === 'play' && B.hurt <= 0 && B.rush <= 0 && gaze.missBy(eyeAt, B.x, B.y + 0.7) < 0.6) {
      // found: carried back down toward the cushions, which is toward home
      B.hurt = 1.2; B.vy = Math.min(B.vy, -6); pound = false; hold = null; runBites.push('eye'); lastHurt = { kind: 'eye', rare: '', t: time };
      if (combo > 0) pop('COMBO LOST', 'zzz', toScreen(B.x, B.y + 2.4)); combo = 0; comboT = 0;
      audio.whoosh(); vibrate(60);
      pop('SENT BACK!', 'eye');
    } else if (state === 'play' && B.hurt <= 0) {
      addCombo(toScreen(B.x, B.y + 2.4), 'DODGED');
    }
  }
  if (ws) ws.stare = gaze.stare;
  document.body.classList.toggle('stare', gaze.phase !== 'idle' && (state === 'play' || state === 'dive'));
}

// ---------------------------------------------------------------- team & combo HUD
const teamEl = document.getElementById('team');
const comboEl = document.getElementById('combo');
const curseEl = document.getElementById('curse');
// the kick ring: fills as the kick comes back, glows when it is ready
const kickEl = document.getElementById('kick');
const kickArc = kickEl?.querySelector<SVGCircleElement>('.fg') ?? null;
let kickShown = -1;
function setKickUi() {
  if (!kickEl || !kickArc) return;
  const f = 1 - kickCD / KICK_CD, q = Math.round(f * 200);
  if (q === kickShown) return;
  kickShown = q;
  kickArc.style.strokeDashoffset = String((1 - f) * 157.1);
  kickEl.classList.toggle('ready', kickCD <= 0);
}
function setTeamUi() {
  if (!teamEl) return;
  const cb = document.getElementById('compBtn');
  if (cb) {
    cb.className = companion ?? '';
    show(cb, companion !== null);
    cb.classList.toggle('ready', companion === 'george' ? pugCharge > 0 : true);
    cb.innerHTML = companion === 'george' ? `<b>G</b>POUND<i>${pugCharge > 0 ? '•' : ''}</i>` : '<b>O</b>OWL<i>fetch</i>';
  }
}
document.getElementById('compBtn')?.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); groundPound(); });

// coming from the house: a way back, and the house can pick who plays
function setHouseUi() {
  for (const id of ['houseBtn', 'overHouse']) { const el = document.getElementById(id); if (el) show(el, FROM_HOUSE); }
}
if (FROM_HOUSE) {
  // they came down the couch from the house, so the way home is as big a ticket as AGAIN, and the start screen is the small one
  const oh = document.getElementById('overHouse'), hm = document.getElementById('home');
  if (oh && hm) { oh.classList.add('gobtn'); oh.innerHTML = 'HOME'; oh.parentElement!.parentElement!.insertBefore(oh, oh.parentElement); hm.innerHTML = '<b>start screen</b>'; }
}
for (const id of ['houseBtn', 'overHouse']) { const el = document.getElementById(id); if (el) el.onclick = () => { audio.click(); location.href = HOUSE_URL; }; }

// the Book page for each lost thing that stands in for a seat
const LOOK_PAGE: Record<string, string> = { kernel: 'kernel', puff: 'puff', fork: 'fork', spoon: 'spoon', remote: 'oldremote', tray: 'tvdinner', card: 'king', bunny: 'bunny', breath: 'breath' };
function meet(id: string) { if (!BDAY || met.has(id)) return false; met.add(id); book.see(id); return true; }

// No near misses (Luke): a seat whose top would come up to her head or lower at the top of a jump is a seat
// she makes. While she is rising under one, gravity eases off just enough that the jump tops out a little above it,
// so it reads as a big effort rather than a tug. Anything higher is kept off to the side by the generator (world.ts nearMiss).
const CATCH_MIN_G = 0.4;    // never ease gravity below this share (a late sideways steer under a seat gets no help)
let catching = false;
function reachG(g: number) {
  catching = false;
  if (B.vy <= 0 || state !== 'play' || B.rush > 0) return g;
  const apex = B.y + (B.vy * B.vy) / (2 * g);
  let best = Infinity;
  for (const p of level.platforms) {
    if (p.broken) continue;
    const top = p.y + PLAT_H / 2;
    if (top <= apex || top > apex + CATCH || top < B.y) continue;
    if (Math.abs(B.x - p.x) >= p.w / 2 + 0.28) continue;
    if (top < best) best = top;
  }
  if (best === Infinity) return g;
  const g2 = (B.vy * B.vy) / (2 * (best + 0.18 - B.y));
  if (g2 < g * CATCH_MIN_G) return g;
  catching = true;
  return g2;
}

// ---- SAFE LANDINGS (from Dad's version, round 9). A fall should be your own doing.
/** how far past the end of a seat still counts: she is pulled onto the end of it and bounces off the top like any landing */
const EDGE = 0.34;
let edgeDX = 0;      // how far beside the seat she still is drawn after a near miss; it closes in a few frames
let strand = 0;      // plain bounces in a row with nothing in reach above
function edgeSave(p: Platform, side: number) {
  // always from on top: she used to be drawn hanging beside the seat, which read as jumping from the middle of it (Luke, 2026-12-29)
  const x = p.x + side * (p.w / 2 - 0.05); edgeDX = B.x - x; B.x = x; B.vx *= 0.3;
  land(p);
  shake = Math.max(shake, 0.15); vibrate(18); audio.swish();
  particles.emit(p.x + side * p.w / 2, p.y + PLAT_H / 2, 0.3, 8, { color: [0xffffff, 0xf3e9d6], speed: 2.2, up: 1.6, size: 0.07, life: 0.4, spread: 0.6 });
}
/** a seat that puffs up out of the stuffing when the couch owes her one */
function puff(x: number, y: number) {
  const p = level.add('normal', x, y, 1.9); p.group.scale.setScalar(0.001); (p as any).born = 0;
  particles.emit(x, y, 0, 12, { color: [0xf3e9d6, 0xffffff, 0xd9c3a0], speed: 2.5, up: 0.5, size: 0.11, life: 0.5, grow: 0.8, spread: 1.6 });
}
/** how far above `y` the next thing to land on (or climb) is */
function nextUp(y: number) {
  let next = Infinity;
  for (const q of level.platforms) if (!q.broken && q.y > y + 0.4 && q.y < next) next = q.y;
  for (const c of level.combs) if (c.y + c.h > y + 1.5 && c.y - 0.4 < next) next = Math.max(y + 0.5, c.y - 0.4);
  return next - y;
}
/** from height y: while the next seat is more than a plain bounce away, seats puff up a bounce apart */
function wayOn(y: number, x: number) {
  const lim = playHalfW - 1.1; let sx = x, made = 0;
  for (let i = 0; i < 6 && nextUp(y) > 3.1; i++) {
    y += 2.6;
    const side = sx > 0 ? -1 : 1, want = THREE.MathUtils.clamp(sx + side * 1.7, -lim, lim);
    sx = [want, -want, 0].find((v) => level.free(v, y + 0.2, 0.8)) ?? want;   // not on top of a penny or in a creature's lane, if there is room
    puff(sx, y); made++;
  }
  return made;
}
/** whatever was carrying her lets go: if there is no solid seat she could steer onto, one puffs up underneath */
function safeSeat(vy: number) {
  if (!BDAY) return;
  const apex = B.y + (vy * vy) / (2 * G), lo = Math.max(B.y - 5, camY - halfH + 1.6), hi = apex - 0.5;
  for (const p of level.platforms) {
    if (p.broken || p.type === 'crumble' || p.type === 'popcorn') continue;
    const top = p.y + PLAT_H / 2;
    if (top > lo && top < hi && Math.abs(p.x - B.x) < p.w / 2 + 2.4) return;
  }
  const x = THREE.MathUtils.clamp(B.x, -playHalfW + 1.1, playHalfW - 1.1);
  let y = Math.max(B.y - 1.3, lo + 0.2);
  for (let i = 0; i < 4 && level.platforms.some((q) => !q.broken && Math.abs(q.x - x) < q.w / 2 + 1.2 && Math.abs(q.y - y) < 0.9); i++) y -= 0.9;
  puff(x, y); audio.flump();
  wayOn(y, x);   // let go in the middle of a long empty stretch: a way on from it too
}

function land(p: Platform) {
  if (BDAY) show(ui.hint, false);   // she has landed on a seat, so she knows how (Luke 2026-12-29)
  const top = p.y + PLAT_H / 2;
  B.y = top;
  B.vy = BOUNCE;
  justLanded = true;
  if (BDAY) {
    slip = weather.land(p);
    if (slip > 0.15) { audio.snowStep(); particles.emit(B.x, top + 0.1, 0.2, Math.round(6 + 12 * slip), { color: [0xffffff, 0xdfeaff], speed: 2.6, up: 1.6, size: 0.1, life: 0.55, spread: 1.4 }); }
  }
  refill(); setTeamUi();
  p.bounce = 1;
  // a kernel that popped, a leap that was missed: the second plain bounce in a row with nothing in reach puffs up a way on
  if (BDAY && p.type !== 'spring' && p.type !== 'bunny' && p.type !== 'spoon' && p.type !== 'popcorn' && p.type !== 'star' && nextUp(p.y) > 3.3) { if (++strand >= 2) { strand = 0; if (wayOn(p.y, p.x)) audio.flump(); } } else strand = 0;
  if (p.look) meet(LOOK_PAGE[p.look]);
  if (pound) {
    // George's ground pound lands: a mega bounce, and crumbly platforms are smashed to bits
    pound = false;
    B.vy = SPRING * 0.92;
    bob.kick(14); bob.play('flip', 0.05);
    shake = Math.max(shake, 0.45); vibrate(50);
    audio.crumble(); audio.spring();
    pop('KA-THUMP!', 'boing');
    particles.emit(B.x, top, 0, 26, { color: [0xffc66b, 0x8a7a6a, 0xffffff], speed: 6, up: 2, size: 0.16, life: 0.6, grow: 1, spread: 2 });
    if (p.type === 'crumble') level.breakPlatform(p);
    if (p.type === 'popcorn') popKernel(p);
    gum = false;
    return;
  }
  bob.kick(9);
  bob.play('land', 0.06);
  (bob as any).landed?.(); landT = 0; landTop = top;
  const colors = p.look === 'puff' ? [0xff9420, 0xffc060, 0xffe0a0] : p.look === 'kernel' ? [0xfff6dc, 0xffffff, 0xf6b62e] : p.look === 'bunny' ? [0xd8d2e6, 0xffffff, 0xbdb6cc]
    : p.type === 'crumble' ? [0xc98a4b, 0x7a4a22] : p.type === 'moving' ? [0xffffff, 0x2fd4ff] : [0xffffff, 0xffd6f2, 0xbff3ff, 0xfff3a0];
  particles.emit(B.x, top, 0, 10, { color: colors, speed: 3, up: 1, size: 0.13, life: 0.45, grow: 1, spread: 1.4 });

  if (p.type === 'spring') {
    B.vy = SPRING; gum = false;
    bob.play('flip', 0.05);
    audio.spring();
    pop('BOING!', 'boing');
    shake = Math.max(shake, 0.25);
    vibrate(25);
    return;
  }
  if (p.type === 'bunny') {
    // the friendly dust bunny: springier than any spring
    B.vy = BUNNY; gum = false; p.bounce = 1.6;
    bob.play('flip', 0.05);
    audio.spring(); audio.boing(1.5);
    pop('BOING!', 'boing');
    particles.emit(B.x, top, 0, 16, { color: [0xd8d2e6, 0xffffff, 0xf2a4b8], speed: 4, up: 2, size: 0.12, life: 0.7, grow: 0.6, spread: 1.6 });
    shake = Math.max(shake, 0.3); vibrate(30);
    return;
  }
  if (p.type === 'popcorn') {
    // one bounce and the kernel goes off under her
    B.vy = POP; gum = false;
    popKernel(p); audio.kernel();
    pop('POP!', 'boing');
    particles.emit(p.x, top, 0, 14, { color: [0xfff6dc, 0xffffff, 0xf6b62e], speed: 5, up: 2, size: 0.12, life: 0.5, spread: 1.5 });
    shake = Math.max(shake, 0.15); vibrate(20);
    return;
  }
  if (p.type === 'fork') {
    // a diving board: the nearer the tip (the far end from where it is stuck in), the bigger the spring
    const u = THREE.MathUtils.clamp((-(p.side ?? 1) * (B.x - p.x) + p.w / 2) / p.w, 0, 1);
    B.vy = BOUNCE * (1 + 0.32 * u); gum = false; p.bounce = 0.5 + u;
    audio.twang(u);
    if (u > 0.55) { pop('TWANG!', 'boing'); bob.play('flip', 0.05); vibrate(20); }
    return;
  }
  if (p.type === 'spoon') {
    // she drops into the bowl; a moment later the spoon flings her
    hold = { kind: 'spoon', t: 0, p }; p.act = 0; B.vy = 0; B.vx = 0; gum = false;
    audio.clink();
    return;
  }
  if (p.type === 'crumble') { level.breakPlatform(p); audio.crumble(); }
  if (p.type === 'star' && (p.star || p.look === 'breath')) { gum = false; startDive(); return; }
  if (BDAY && p.look === 'remote') {
    chan = chan >= 13 ? 2 : chan + 1;
    audio.channel(chan);
    pop('CH ' + chan, 'perfect', toScreen(p.x, top + 1.1));
  }
  if (BDAY && p.look === 'tray' && !met.has('warm')) {
    met.add('warm'); pop('STILL WARM', 'find', toScreen(p.x, top + 1.2));
    particles.emit(p.x, top + 0.2, 0, 12, { color: [0xffffff, 0xfff3d0], speed: 0.8, up: 1.6, size: 0.14, life: 1.1, grow: 0.8, spread: 1.6 });
  }
  if (gum) {
    // gum on her shoe from the fuzzy lollipop: this bounce barely gets off the seat
    gum = false; B.vy *= 0.58;
  }
  audio.boing(0.9 + Math.random() * 0.25);
}

// What happens while one of the lost things has hold of her (see `hold`).
function holdStep(dt: number) {
  const h = hold; if (!h) return;
  if (B.hurt > 0 || state !== 'play') { hold = null; return; }
  h.t += dt;
  if (h.kind === 'spoon') {
    const top = h.p.y + PLAT_H / 2;
    B.vx = 0; B.vy = 0; B.x += (h.p.x - B.x) * Math.min(1, dt * 22);
    B.y = top - spoonDip(h.t);
    if (h.t >= SPOON_HOLD) {
      hold = null; B.y = top; B.vy = FLING;
      bob.play('flip', 0.05); bob.kick(-7);
      audio.fling(); pop('FLING!', 'boing'); shake = Math.max(shake, 0.25); vibrate(25);
      particles.emit(B.x, top, 0, 12, { color: [0xdde3ec, 0xffffff, 0xf0c060], speed: 4, up: 3, size: 0.09, life: 0.45 });
    }
    return;
  }
  // the comb: up the teeth she goes, one pluck at a time
  const c = h.c;
  B.vx = 0; B.vy = 0; B.x += (c.x - B.x) * Math.min(1, dt * 20);
  B.y += COMB_RUN * dt;
  const tooth = Math.floor((B.y - c.y) / COMB_STEP);
  if (tooth !== h.n) { h.n = tooth; audio.pluck(Math.max(0, tooth)); c.shake = 1; particles.emit(c.x, B.y, 0.1, 2, { color: [0xf09a2c, 0xffe0a0], speed: 1.5, size: 0.06, life: 0.3 }); }
  if (B.y >= c.y + c.h - 0.05) {
    hold = null; B.vy = BOUNCE + 2; refill(); setTeamUi();
    bob.play('jump', 0.05); bob.kick(-6);
    pop('BRRRIP!', 'boing'); vibrate(20);
  }
}

function startDive() {
  state = 'dive';
  diveT = 0;
  dive.x0 = B.x; dive.y0 = B.y;
  if (BDAY) audio.breath(); else audio.dive();
  flash();
  vibrate(60);
  pop(BDAY ? 'WHOOSH!' : 'SUPER BOOST!', 'super', { x: VW() / 2, y: window.innerHeight * 0.32 });
  // a spiral of pennies to scoop up on the way
  level.fill(B.y + DIVE_RISE + 25);
  const nc = BDAY ? 20 : 14;
  for (let i = 0; i < nc; i++) {
    const t = i / (nc - 1);
    level.tryBolt(Math.sin(t * Math.PI * 3) * 1.4, B.y + 3 + t * (DIVE_RISE - 6));
  }
}

// The end of a run, told one thing at a time: how high, where that is on the climb, what
// came back with you, and the one next thing to aim for. Tap the sheet to see it all at once.
function countUp(el: HTMLElement, to: number, fmt: (n: number) => string, delay: number, dur = 700) {
  el.textContent = fmt(0);
  const t0 = performance.now() + delay;
  const tick = () => {
    const u = Math.min(1, Math.max(0, (performance.now() - t0) / dur)), e = 1 - Math.pow(1 - u, 3);
    el.textContent = fmt(Math.round(to * e));
    if (u < 1 && state === 'over' && !$('recap').classList.contains('skip')) requestAnimationFrame(tick); else el.textContent = fmt(to);
  };
  requestAnimationFrame(tick);
}
const ftGap = (to: number, from: number) => comma(feet(to) - feet(from)) + ' ft';
function showRecap(score: number, isBest: boolean, prevBest: number) {
  if (testFt) isBest = false;
  const recap = $('recap'); recap.classList.remove('skip'); recap.scrollTop = 0;
  recap.onclick = (e) => { if (!(e.target as HTMLElement).closest('button')) recap.classList.add('skip'); };
  const zone = zoneOf(score), nz = nextZone(score);
  $('overTitle').textContent = isBest ? 'Your highest climb yet!' : score >= prevBest * 0.8 && score > 30 ? 'So close to your best' : score < 20 ? 'Oof. Shake it off' : 'Nice climb';
  if (testFt) $('overTitle').textContent = 'Test climb';
  show(ui.newBest, isBest);
  countUp(ui.overScore, feet(score), (n) => comma(n) + ' ft', 300);
  ui.overBest.textContent = ftText(testFt ? save.best : Math.max(prevBest, score));
  drawLadder($('overLadder'), prevBest, score);
  const firstTime = isBest && zone.m > 0 && prevBest < zone.m;
  $('overZone').innerHTML = firstTime ? `You made it to <b>${zone.name}</b> for the first time!` : `You climbed to <b>${zone.name}</b>.`;
  // what came back with you, one row at a time
  const rows = $('overRows'); rows.innerHTML = '';
  let i = 2;
  const row = (icon: string, title: string, sub: string, kick = '', extra = '') => {
    const d = document.createElement('div'); d.className = 'rrow st'; d.style.setProperty('--i', String(i++));
    d.innerHTML = `<span class="ic">${icon}</span><span>${kick ? `<small class="kick">${kick}</small>` : ''}<b>${title}</b><small>${sub}</small></span>${extra}`;
    rows.appendChild(d); return d;
  };
  if (BDAY) {   // coins, buttons and thread side by side: one short row, so the ticket stays short
    const kept = purse.have(), d = document.createElement('div'); d.className = 'goods st'; d.style.setProperty('--i', String(i++));
    d.innerHTML = ([['', runBolts, kept.coins], ['button', runGoods.button, kept.button], ['thread', runGoods.thread, kept.thread]] as const)
      .map(([k, got, all]) => `<span><i class="nut ${k}"></i><b>+${got}</b><small>have ${all}</small></span>`).join('');
    rows.appendChild(d);
    if (runBolts > 0) countUp(d.querySelector('b')!, runBolts, (n) => `+${n}`, 1300, 600);
  } else row('<span class="nut"></span>', `${runBolts} coins`, `Your jar holds ${save.bolts}`);
  if (BDAY && runFinds.length) {
    const uniq = [...new Set(runFinds)];
    const thumbs = uniq.slice(0, 4).map((id) => { const p = book.pic(id); return p ? `<img src="${p}" alt="">` : ''; }).join('');
    row(String(runFinds.length), runFinds.length === 1 ? (FIND_NAMES[uniq[0]] ?? 'A find') : `${runFinds.length} things from the couch`, 'Safe in your Finds box', 'Found', `<span class="thumbs">${runFinds.length > 1 ? thumbs : ''}</span>`)
      .querySelector('.ic')!.innerHTML = runFinds.length === 1 && book.pic(uniq[0]) ? `<img src="${book.pic(uniq[0])}" alt="">` : String(runFinds.length);
  }
  const pages = runNew.filter((id) => !FIND_NAMES[id]);
  if (BDAY && runNew.length) row(String(runNew.length), runNew.length === 1 ? book.name(runNew[0]) : `${runNew.length} new pages`, runNew.length === 1 ? 'A new page in your Book' : runNew.slice(0, 3).map((id) => book.name(id)).join(', ') + (runNew.length > 3 ? ' and more' : ''), 'Book of Weird Things');
  void pages;
  if (BDAY && bestCombo > 0) row('x' + (bestCombo + 1), `Close call combo x${bestCombo + 1}`, 'Skim past creatures to keep it going');
  if (BDAY && dailyRun) { const f = finishDaily(score); row(String(streakNow()), `Daily tower: ${ftText(f.best)} today`, f.isBest && score > 0 ? 'Your best on today\'s tower' : `Day ${streakNow()} of your streak`); }
  const nx = $('overNext'); nx.style.setProperty('--i', String(i));
  nx.innerHTML = !isBest && prevBest - score > 0 && prevBest - score <= 60 ? `Next: just <b>${feet(prevBest) - feet(score) + 1} ft</b> more beats your best.`
    : nz?.m === TOP_M && topKnown() ? `Next: <b>the little door</b> is ${ftGap(TOP_M, score)} higher.`
    : nz ? `Next: <b>${nz.name}</b> is ${ftGap(nz.m, score)} higher.` : 'Next: see how far past the light you can get.';
  if (testFt) nx.textContent = 'Just a test: nothing from it is kept.';
}

function gameOver() {
  state = 'over';
  overT = 0; hold = null; endRide(); for (const k of kids) (k as any).hang = 0;
  show(ui.hint, false);
  if (teamEl) show(teamEl, false); if (comboEl) show(comboEl, false); if (curseEl) show(curseEl, false); if (kickEl) show(kickEl, false);
  audio.gameOver();
  audio.setIntensity(0);
  vibrate(120);
  recordRun();
  setTimeout(() => { if (state === 'over') { show(ui.over, true); show(ui.hud, false); show($('wallet'), !BDAY); setWallet(); } }, 900);
}
/** a climb that started at the house couch sends its pennies home as money (Luke 2026-12-27). The house counts them and keeps the daily limit. */
function penniesHome() { if (!testFt && BDAY && FROM_HOUSE) { sendPennies(runBolts - sentBolts); sentBolts = runBolts; } }
/** the run is over, by a fall or (`out`) by the door at the top: keep what counts, and leave the house a note */
function recordRun(out = false) {
  const score = Math.floor(maxY * METERS * FT) / FT;   // whole feet, the number on the tape
  if (testFt) return showRecap(score, false, save.best);
  if (BDAY && !autopilot) climbs.add(score * FT + 1e-6, out ? 'top' : 'fall');
  const isBest = score > save.best, bestBefore = save.best;
  // the house may have spent pennies since this page loaded: re-read the wallet first
  const fresh = loadSave();
  save.bolts = fresh.bolts;
  save.best = Math.max(save.best, fresh.best, score);
  if (!BDAY) save.bolts += runBolts;
  store(save); penniesHome();
  const prevBest = isBest ? Math.max(fresh.best, bestBefore) : save.best;
  if (!out) showRecap(score, isBest && score > 0, prevBest);
  // a note for the house, so the girls can talk about the run when they get home
  try {
    localStorage.setItem('couch.lastRun.v1', JSON.stringify({
      at: Date.now(), hero: isMila() ? 'mila' : 'keira', metres: Math.floor(score), best: Math.floor(save.best), newBest: isBest && score > 0, zone: zoneOf(score).name,
      firstTimeInZone: isBest && zoneOf(score).m > 0 && prevBest < zoneOf(score).m, pennies: runBolts, finds: runFinds, newPages: runNew,
      bestCombo: bestCombo > 0 ? bestCombo + 1 : 0, cursed: runCurses, bitten: runBites, daily: !!dailyRun,
    }));
  } catch { /* storage blocked */ }
}

// ---------------------------------------------------------------- skins screen
function openSkins() {
  audio.unlock(); audio.click();
  state = 'skins';
  previewSkin = save.skin;
  bob.spin = 0; bob.twirl = 0; bob.lean = 0; bob.idle = true; bob.play('idle', 0.2);
  B.x = 0; B.z = 0; B.vx = 0; B.vy = 0; bob.root.position.set(0, 0, 0);
  startCloud.visible = false;
  show(ui.title, false); show(ui.menu, false); show(ui.over, false); show(ui.skins, true); show($('wallet'), true);
  camBlendTarget = 0;
  buildSkinGrid();
}
function closeSkins() {
  audio.click();
  bob.setPalette(save.skin);
  toTitle();
}
function buildSkinGrid() {
  ui.skinGrid.innerHTML = '';
  for (const s of SKINS) {
    const p = ALL_PALETTES[s.id];
    const b = document.createElement('button');
    b.className = 'swatch' + (s.id === previewSkin ? ' sel' : '') + (save.owned.includes(s.id) ? '' : ' locked') + (s.id === save.skin ? ' equipped' : '');
    b.style.setProperty('--a', p.shell[0]);
    b.style.setProperty('--b', (p.pod ?? p.shell)[0]);
    b.style.setProperty('--g', p.glow[0]);
    b.style.setProperty('--j', p.joint[0]);
    b.onclick = () => { previewSkin = s.id; bob.setPalette(s.id); audio.click(); buildSkinGrid(); };
    ui.skinGrid.appendChild(b);
  }
  const s = SKINS.find((k) => k.id === previewSkin)!;
  const owned = save.owned.includes(s.id);
  ui.skinName.textContent = s.name;
  if (owned) {
    ui.skinAction.textContent = s.id === save.skin ? 'EQUIPPED' : 'EQUIP';
    ui.skinAction.disabled = s.id === save.skin;
    show(ui.skinBuy, false);
  } else {
    const can = save.bolts >= s.price;
    ui.skinAction.innerHTML = `UNLOCK <span class="nut"></span> ${s.price}`;
    ui.skinAction.disabled = !can;
    show(ui.skinBuy, !!s.usd && !BDAY);   // one fair price up front: nothing is sold inside the game
    ui.skinBuy.textContent = `BUY ${s.usd ?? ''}`;
  }
}
ui.skinAction.onclick = () => {
  const s = SKINS.find((k) => k.id === previewSkin)!;
  if (!save.owned.includes(s.id)) {
    if (save.bolts < s.price) return;
    save.bolts -= s.price;
    save.owned.push(s.id);
    audio.buy();
    bob.play('cheer', 0.1);
    flash();
  } else audio.click();
  save.skin = s.id;
  store(save);
  setWallet();
  buildSkinGrid();
};
ui.skinBuy.onclick = () => { audio.click(); };

// ---------------------------------------------------------------- input
const keys: Record<string, boolean> = {};
window.addEventListener('keydown', (e) => {
  keys[e.code] = true;
  if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW') {
    e.preventDefault();
    if (state === 'intro') { introPlayer?.next(); return; }
    if (cardUp()) return;
    if (state === 'title') play(); else if (state === 'over' && overT > 1) play(); else boost();
  }
  if (state === 'intro') { if (e.code === 'Escape' || e.code === 'Enter') introPlayer?.skip(); return; }
  if (e.code === 'Escape' && cardUp()) { backOnce(); return; }
  if (e.code === 'KeyP' || e.code === 'Escape') togglePause();
});
window.addEventListener('keyup', (e) => { keys[e.code] = false; });

interface Ptr { id: number; x0: number; t0: number; bx0: number; moved: number }
const ptrs = new Map<number, Ptr>();
window.addEventListener('pointerdown', (e) => {
  if ((e.target as HTMLElement).closest('button, .panel')) return;
  audio.unlock();
  if (state !== 'play' && state !== 'dive') return;
  if (tilt.active || ptrs.size > 0) boost(); // tilt mode: every tap boosts. second finger always boosts
  ptrs.set(e.pointerId, { id: e.pointerId, x0: e.clientX, t0: performance.now(), bx0: e.clientX, moved: 0 });
});
window.addEventListener('pointermove', (e) => {
  const p = ptrs.get(e.pointerId);
  if (!p) return;
  p.moved = Math.max(p.moved, Math.abs(e.clientX - p.x0));
  // with tilt steering, a tap that slides a little is still just a tap, not a steer
  if (tilt.active && p.moved < 24) { p.bx0 = e.clientX; return; }
  // drag moves Bob directly: a swipe across ~70% of the screen crosses the play area
  const unitsPerPx = (playHalfW * 2) / (VW() * 0.7);
  B.dragDX += (e.clientX - p.bx0) * unitsPerPx;
  p.bx0 = e.clientX;
});
const endPtr = (e: PointerEvent) => {
  const p = ptrs.get(e.pointerId);
  if (!p) return;
  ptrs.delete(e.pointerId);
  if (!tilt.active && performance.now() - p.t0 < 230 && p.moved < 14) boost(); // quick tap = boost
};
window.addEventListener('pointerup', endPtr);
window.addEventListener('pointercancel', (e) => ptrs.delete(e.pointerId));

function togglePause(force?: boolean) {
  if (state !== 'play' && state !== 'dive' && !paused) return;
  paused = force ?? !paused;
  show(ui.pause, paused);
  if (paused) audio.stopMusic(); else { audio.startMusic(1); tiltRecenter(); }
}
document.addEventListener('visibilitychange', () => { if (document.hidden) togglePause(true); });
// Ship round 8, the game as an app (src/app.ts, the same file as the house's). Going to the background pauses a run
// even where the page is not told it is hidden, and the Android back button steps back one thing at a time:
// out of the story, the Book or the look shop, into a pause, off the score card, and from the start screen home.
onSleep(() => { togglePause(true); audio.sleep(); });
/** the Book or the settings card is open over the start page */
function cardUp() { return state === 'title' && ['book', 'settings'].some((id) => !$(id).classList.contains('hidden')); }
function backOnce(): boolean {
  const up = (id: string) => { const el = document.getElementById(id); return !!el && !el.classList.contains('hidden'); };
  if (state === 'loading') return true;
  if (state === 'intro') { introPlayer?.skip(); return true; }
  if (up('book')) { $('bookBack').click(); return true; }
  if (up('settings')) { settings(false); return true; }
  if (state === 'skins') { closeSkins(); return true; }
  if (paused) return true;
  if (state === 'play' || state === 'dive' || state === 'launch') { togglePause(true); return true; }
  if (state === 'over') { toTitle(); return true; }
  if (state === 'title' && (FROM_HOUSE || APP)) { location.href = HOUSE_URL; return true; }
  return false;
}
onBack(backOnce);
(window as any).__r8 = { APP, backOnce };

let cartDir = 1;
let heroSel = 0;
try { heroSel = localStorage.getItem(K('ung_hero')) === 'mila' ? 1 : 0; } catch { /* storage blocked */ }
const titleZ = [0, 0];
const HOP_G = 15, hop = [{ y: 0, vy: 0, wait: 0.25, contact: 0.25, vIn: 3.6, next: 3.8, depth: 0.7, n: 0, flip: false, v0: 4 }, { y: 0, vy: 0, wait: 0.4, contact: 0.4, vIn: 4, next: 4.6, depth: 0.8, n: 0, flip: false, v0: 5 }];
function pickHero(i: number, greet = true) {
  heroSel = i;
  try { localStorage.setItem(K('ung_hero'), i ? 'mila' : 'keira'); } catch { /* storage blocked */ }
  document.getElementById('pickKeira')?.classList.toggle('sel', i === 0);
  document.getElementById('pickMila')?.classList.toggle('sel', i === 1);
  if (greet && state === 'title' && kids[i]) {
    audio.click();
    hop[i].next += 1.2;   // she answers with a bigger bounce
  }
}
// where a height sits along the climb: each named stretch gets an equal share of the bar
function climbPos(m: number) {
  let i = 0; while (i < ZONES.length - 1 && m >= ZONES[i + 1].m) i++;
  const f = i < ZONES.length - 1 ? (m - ZONES[i].m) / (ZONES[i + 1].m - ZONES[i].m) : Math.min(1, (m - ZONES[i].m) / 500) * 0.45;
  return Math.min(1, (i + f) / (ZONES.length - 0.55));
}
function nextZone(m: number) { return ZONES.find((z) => z.m > m); }
function zoneOf(m: number) { let i = 0; while (i < ZONES.length - 1 && m >= ZONES[i + 1].m) i++; return ZONES[i]; }
/** draws the climb bar: named stops, how far the best run got, and (after a run) this run's marker */
function drawLadder(el: HTMLElement, best: number, run?: number) {
  el.innerHTML = '<i class="track"></i><i class="fill best"></i><i class="fill run"></i>';
  (el.querySelector('.best') as HTMLElement).style.width = (climbPos(best) * 100).toFixed(1) + '%';
  ZONES.forEach((z, i) => {
    if (!i) return;
    const d = document.createElement('i'); d.className = 'stop' + (best >= z.m ? ' got' : ''); d.style.left = (climbPos(z.m) * 100).toFixed(1) + '%';
    d.textContent = best >= z.m ? '' : '?'; el.appendChild(d);
  });
  const me = document.createElement('i'); me.className = 'me';
  me.style.backgroundImage = getComputedStyle(document.querySelector(heroIdxSafe() ? '.hero.mila .face' : '.hero.keira .face')!).backgroundImage;
  el.appendChild(me);
  const to = run ?? best, fill = el.querySelector('.run') as HTMLElement;
  if (run === undefined) { me.style.transition = 'none'; fill.style.transition = 'none'; }
  const go = () => { me.style.left = (climbPos(to) * 100).toFixed(1) + '%'; fill.style.width = (climbPos(to) * 100).toFixed(1) + '%'; };
  if (run === undefined) go(); else setTimeout(go, 900);
}
function heroIdxSafe() { return state === 'title' ? heroSel : Math.max(0, kids.indexOf(bob as Buddy)); }
setPlaying(() => (heroIdxSafe() ? 'mila' : 'keira'));
function setHome() {
  const best = save.best, nz = nextZone(best), lad = document.getElementById('homeLadder');
  if (!lad) return;
  drawLadder(lad, best);
  $('climbBest').textContent = best > 0 ? `Best ${ftText(best)}` : '';
  $('climbNext').innerHTML = best <= 0 ? `First stop: <b>${ZONES[1].name}</b>, ${ftText(ZONES[1].m)} up`
    : nz ? `${ftGap(nz.m, best)} to <b>${nz.name}</b>` : `Past <b>${zoneOf(best).name}</b>, nobody knows`;
  const bar = document.getElementById('bookBar'); if (bar) bar.style.width = (book.found / BOOK_TOTAL * 100).toFixed(0) + '%';
  let seen = 0; try { seen = Number(localStorage.getItem(K('ung_book_seen')) || 0); } catch { /* storage blocked */ }
  for (const id of ['bookNew', 'setNew']) { const nb = document.getElementById(id); if (nb) { const n = book.found - seen; show(nb, n > 0); nb.textContent = String(n); } }
}
/** the settings card on the start page: the Book, the Finds box and the sound */
function settings(on: boolean) {
  show($('settings'), on); const note = document.getElementById('climbsN'), c = climbs.sum(); if (!on || !note) return;
  note.textContent = c.n ? `${c.n} climb${c.n > 1 ? 's' : ''} here. Half passed ${comma(c.half)} ft.` : 'No climbs here yet.';
}
const TEST_NAME: Record<string, string> = { tv: 'TV', sit: 'Sits down', lights: 'Lights out', warm: 'Warm air', night: 'Night light', shape: 'Huge shape' };
$('play').onclick = () => play(BDAY ? heroSel : undefined, BDAY ? false : undefined);
if (BDAY) {
  $('pickKeira').onclick = () => { pickHero(0); setHome(); };
  $('pickMila').onclick = () => { pickHero(1); setHome(); };
  $('dailyBtn').onclick = () => play(heroSel, true);
  const bookEl = $('book');
  $('bookBtn').onclick = () => { audio.unlock(); audio.click(); settings(false); $('bookTitle').textContent = 'Book of Weird Things'; book.build($('bookGrid'), $('bookCount'), tip); show(bookEl, true); show(ui.menu, false); try { localStorage.setItem(K('ung_book_seen'), String(book.found)); } catch { /* storage blocked */ } setHome(); };
  $('findsBtn').onclick = () => { audio.unlock(); audio.click(); settings(false); $('bookTitle').textContent = 'Finds'; book.buildFinds($('bookGrid'), $('bookCount')); $('bookGrid').scrollTop = 0; show(bookEl, true); show(ui.menu, false); };
  $('setBtn').onclick = () => { audio.unlock(); audio.click(); settings(true); };
  if (TESTING) {
    const row = document.createElement('div'); row.id = 'testRow'; row.innerHTML = '<small>Test: start at</small>';
    for (const [kind, ft] of [...PLAN.map(([k, f]) => [k, f] as const), ...Object.entries(SPOTS), ['static', MEET.static!] as const].sort((a, b) => a[1] - b[1])) { const b = document.createElement('button'); b.innerHTML = `${TEST_NAME[kind] ?? kind}<i>${comma(ft)} ft</i>`; b.dataset.k = kind; b.onclick = () => { settings(false); play(heroSel, false, ft - 80); }; row.append(b); }
    const note = document.createElement('small'); note.id = 'climbsN'; row.append(note);
    $('setBack').before(row);
  }
  $('setBack').onclick = () => { audio.click(); settings(false); };
  $('settings').onclick = (e) => { if (e.target === e.currentTarget) settings(false); };   // a tap beside the card closes it too
  $('bookBack').onclick = () => { audio.click(); show(bookEl, false); show(ui.menu, true); };
}
function setDailyLabel() {
  const el = document.getElementById('dailyStreak');
  if (el) { const n = streakNow(); el.textContent = n > 0 ? `${n} day streak` : 'A new tower every day'; }
  const bc = document.getElementById('bookBtnN');
  if (bc) bc.textContent = `${book.found}`;
  const fn = document.getElementById('findsN'), ft = document.getElementById('findsT');
  if (fn && ft) { fn.textContent = String(book.findsFound); ft.textContent = String(book.findsTotal); }
  const bt = document.getElementById('bookBtnT');
  if (bt) bt.textContent = String(BOOK_TOTAL);
  pickHero(heroSel, false); setHome();
}
$('again').onclick = () => play();
$('home').onclick = () => { audio.click(); toTitle(); };
$('overSkins').onclick = () => openSkins();
$('skinsBtn').onclick = () => openSkins();
$('skinsBack').onclick = () => closeSkins();
$('pauseBtn').onclick = () => togglePause(true);
$('resume').onclick = () => togglePause(false);
$('quit').onclick = () => { if (BDAY && !testFt && !autopilot) climbs.add(maxY * METERS * FT, 'quit'); penniesHome(); togglePause(false); paused = false; show(ui.pause, false); toTitle(); };
ui.soundBtn.onclick = () => {
  audio.unlock();
  save.muted = !save.muted; store(save);
  audio.setMuted(save.muted);
  ui.soundBtn.classList.toggle('off', save.muted);
  if (!save.muted) audio.startMusic(state === 'title' || state === 'intro' ? 0 : 1);
};
ui.soundBtn.classList.toggle('off', save.muted);
// Sound can only start from a real touch, and on iPhones only some touch events count
// (the end of a tap, not the start). So every tap, click and key press wakes the audio
// and makes sure the music is going, however the game was opened.
const wakeAudio = () => {
  if (state === 'loading') return;
  audio.unlock();
  if (!paused && (FROM_HOUSE || !save.muted)) audio.startMusic(state === 'play' || state === 'dive' || state === 'launch' ? 1 : 0);
};
for (const ev of ['touchend', 'pointerup', 'mousedown', 'click', 'keydown']) window.addEventListener(ev, wakeAudio, { capture: true, passive: true });
document.addEventListener('visibilitychange', () => { if (document.hidden) audio.sleep(); });

// ---------------------------------------------------------------- wrap, hazards, power-ups
function wrapFx() {
  audio.whoosh();
  particles.emit(B.x, B.y + 0.6, 0, 10, { color: [0xff3d8b, 0x2fd4ff, 0xffffff], speed: 3, size: 0.1, life: 0.4 });
}

const hazY = (h: Hazard) => h.kind === 'snapper' ? h.y + 0.55 : h.y;
function hitHazard(h: Hazard) {
  // stomp it from above for a bounce and a reward; touch it any other way and you get knocked down.
  // A Snapper with its jaws open can't be stomped: it bites whatever lands on it.
  const iced = (h.frozen ?? 0) > 0;
  const biting = h.kind === 'snapper' && h.open && !iced;
  if (iced && !(B.vy < 0 && B.y > hazY(h) + 0.05) && B.rush <= 0 && !pound) {
    // brushing a frozen creature shatters it, no bounce
    h.alive = false;
    pop('SHATTER! +5', 'perfect', toScreen(h.x, hazY(h) + 0.6));
    collect(5, true); addCombo(toScreen(h.x, hazY(h) + 1.4), 'SMASH');
    audio.crumble(); vibrate(20);
    particles.emit(h.x, hazY(h), 0, 22, { color: [0xbfefff, 0xffffff, 0x7fd6ff], speed: 6, size: 0.1, life: 0.6 });
    return;
  }
  // the inchworm sock lives on the seat, so coming down on it at all is a stomp
  if (B.rush > 0 || pound || (!biting && B.vy < 0 && B.y > hazY(h) + 0.05) || (h.kind === 'sock' && (B.vy < 0 || justLanded) && B.y > h.y - 0.2)) {
    h.alive = false;
    if (pound) { pop('FLATTENED! +5', 'boing'); collect(5, true); addCombo(toScreen(h.x, hazY(h) + 1.4), 'SMASH'); particles.emit(h.x, h.y, 0, 20, { color: [0xff2d55, 0x3a0b63, 0xffe14a], speed: 6, size: 0.12, life: 0.6 }); shake = 0.3; return; }
    B.vy = BOUNCE + 3; refill(); setTeamUi();
    bob.kick(9); bob.play('flip', 0.05);
    audio.spring(); vibrate(30);
    shake = 0.25;
    const worth = h.rare === 'golden' ? 25 : h.rare === 'ghost' ? 15 : 5;
    pop(h.rare === 'golden' ? 'GOLDEN PEEPER! +25' : h.rare === 'ghost' ? 'GHOST MOTH! +15' : h.kind === 'peeper' ? 'POKED! +5' : h.kind === 'moth' ? 'SHOO! +5' : h.kind === 'snapper' ? 'ZIPPED! +5' : h.kind === 'lantern' ? 'BONK! +5'
      : h.kind === 'sock' ? 'SQUISH! +5' : h.kind === 'ball' ? 'BONK! +5' : h.kind === 'teeth' ? 'CLACK! +5' : 'STOMP! +5', 'boing');
    if (h.kind === 'teeth') audio.clack();
    collect(worth, true);
    if (BDAY) book.stomp(h);
    if (BDAY) addCombo(toScreen(h.x, hazY(h) + 1.4), 'STOMP');
    particles.emit(h.x, h.y, 0, 20, { color: [0xff2d55, 0x3a0b63, 0xffe14a], speed: 6, size: 0.12, life: 0.6 });
    return;
  }
  if (B.hurt > 0) return;
  if (biting) h.t += SNAP_OPEN - (h.t % SNAP_CYCLE);   // the trap snaps shut on you
  B.hurt = 1.2;
  lastHurt = { kind: h.kind, rare: h.rare ?? '', t: time };
  runBites.push(h.rare ?? (h.kind === 'snapper' ? 'snapCushion' : h.kind === 'peeper' ? 'dustBunny' : h.kind === 'lantern' ? 'lintAngler' : h.kind));
  B.vy = -6; B.boostReady = false; perfectStreak = 0; pound = false; hold = null;
  if (BDAY) { pugCharge = 0; setTeamUi(); if (combo > 0) pop('COMBO LOST', 'zzz', toScreen(B.x, B.y + 2.4)); combo = 0; comboT = 0; }
  audio.crumble(); audio.gameOver();
  shake = 0.5; vibrate(100);
  pop(h.kind === 'snapper' ? 'CHOMP!' : h.kind === 'lantern' ? 'GULP!' : h.kind === 'moth' ? 'MOTHED!' : h.kind === 'peeper' ? 'STARED DOWN!' : h.kind === 'brick' ? 'BONK!' : h.kind === 'crayon' ? 'SCRIBBLED!' : h.kind === 'crumb' ? 'CRUNCH!' : h.kind === 'sock' ? 'SOCKED!' : h.kind === 'ball' ? 'BOWLED OVER!' : h.kind === 'teeth' ? 'NIBBLED!' : 'ZAP!', 'boing');
  particles.emit(B.x, B.y + 0.6, 0, 16, { color: [0xffe14a, 0xffffff], speed: 6, size: 0.1, life: 0.5 });
}

/** the stuffing's static: only the spark itself stings, and a kick at either tuft puts an end to it */
function staticStep(h: Hazard) {
  const ph = phaseOf(h), near = Math.abs(h.y - camY) < halfH - 0.5;
  if (near && !h.seen) { h.seen = true; book.see('static'); }
  if (near && ph !== h.cue) { if (ph === 1) audio.crackle(); if (ph === 2) audio.spark(); }
  h.cue = ph;
  const dy = Math.abs(h.y - (B.y + 0.7));
  if (kickT > 0 && h.range.some((x) => Math.hypot(x - B.x, dy) < KICK_R)) { kickHit(h); return; }
  if (ph !== 2 || dy > 0.7 || B.x < h.range[0] - 0.2 || B.x > h.range[1] + 0.2 || B.hurt > 0 || B.rush > 0 || hold) return;
  B.hurt = 1.2; B.vy = Math.min(B.vy, -4); pound = false; perfectStreak = 0; lastHurt = { kind: 'static', rare: '', t: time }; runBites.push('static');
  if (combo > 0) pop('COMBO LOST', 'zzz', toScreen(B.x, B.y + 2.4)); combo = 0; comboT = 0;
  audio.crumble(); vibrate(80); shake = Math.max(shake, 0.3); pop('ZAP!', 'boing');
  particles.emit(B.x, B.y + 0.7, 0.2, 18, { color: [0xffffff, 0xb9c0ff, 0x8f8cff], speed: 6, size: 0.07, life: 0.5 });
}

function hazardsAndPowers(dt: number) {
  if (tilt.calib > 0) tilt.calib -= dt;
  if (B.hurt > 0) B.hurt -= dt;
  if (B.magnet > 0) B.magnet -= dt;
  if (stuck > 0) stuck -= dt;
  if (B.rush > 0) {
    B.rush -= dt;
    B.vy = RUSH_SPEED;
    if (BDAY) {
      // carried by a lost thing going home: a warm glow trailing behind, no flames
      if (Math.random() < 0.6) particles.emit(B.x + (Math.random() - 0.5) * 0.5, B.y + 0.4, 0, 1, { color: [0xffe0a0, 0xffffff, 0xffc66b], speed: 0.8, up: -3, size: 0.09, life: 0.6, grow: 0.3 });
    } else {
      bob.thrust = 1.3;
      if (Math.random() < 0.7) particles.emit(B.x, B.y - 0.1, 0, 2, { color: [0xff7a1a, 0xffd23f, 0xffffff], speed: 1.5, up: -6, size: 0.16, life: 0.4, grow: 0.6 });
    }
    if (B.rush <= 0) { B.vy = 10; refill(); setTeamUi(); endRide(); safeSeat(10); }
  }
  for (const h of level.hazards) {
    if (!h.alive) continue;
    if (h.kind === 'static') { staticStep(h); continue; }
    if (BDAY && !h.seen && Math.abs(h.y - camY) < halfH - 0.5) { h.seen = true; book.see(bookId(h)); }
    if (h.kind === 'lantern' && h.lure && h.parts) {
      // the lanternfish's lure: harmless, and good for a few pennies
      const lx = h.m.position.x + h.parts.fish.scale.x * 0.72, ly = h.m.position.y + 0.34;
      if (Math.abs(lx - B.x) < 0.55 && Math.abs(ly - (B.y + 0.7)) < 0.7) {
        h.lure = false; collect(3, true); audio.magic();
        pop('+' + 3 * mult(), 'plus', toScreen(lx, ly + 0.6));
        particles.emit(lx, ly, 0, 14, { color: [0xfff2a8, 0xffd27a, 0xffffff], speed: 3, size: 0.08, life: 0.5 });
      }
    }
    const dx = Math.abs(h.x - B.x), dy = Math.abs(hazY(h) - (B.y + 0.7));
    if (kickT > 0 && Math.hypot(dx, dy) < KICK_R) { kickHit(h); continue; }
    if (h.kind === 'lolly') {
      // the fuzzy lollipop never hurts. Tread on it and it sticks to her shoe: slow feet, and a feeble next bounce.
      const up = B.y - (h.y - 0.5);
      if (dx < 0.45 && up > -0.15 && up < 0.95 && B.rush <= 0 && B.hurt <= 0) {
        h.alive = false;   // it comes away on her shoe and drops off
        stuck = 1.5; if (B.vy > 0 && !hold) B.vy *= 0.6; else gum = true;
        audio.squelch(); vibrate(30);
        pop('STICKY!', 'zzz', toScreen(h.x, h.y + 0.8));
        particles.emit(h.x, h.y - 0.3, 0, 10, { color: [0xe8344a, 0xffd0d8, 0xb8b0c4], speed: 2.5, size: 0.09, life: 0.5 });
      }
      continue;
    }
    if (dx < (h.kind === 'lantern' ? 0.5 : 0.6) && dy < 0.85) { hitHazard(h); continue; }
    // close call: skimmed past a live creature without touching it
    if (BDAY && !h.near && B.hurt <= 0 && !((h.frozen ?? 0) > 0) && dx < 1.5 && dy < 1.25) {
      h.near = true;
      addCombo(toScreen(h.x, hazY(h) + 1.1), 'CLOSE CALL');
    }
  }
  if (kickT > 0) kickT -= dt;
  if (kickCD > 0) kickCD = Math.max(0, kickCD - dt);
  if (comboT > 0) { comboT -= dt; if (comboT <= 0) combo = 0; }
  for (const p of level.powers) {
    if (!p.alive || Math.abs(p.x - B.x) > 0.7 || Math.abs(p.y - (B.y + 0.7)) > 0.9) continue;
    p.alive = false;
    collectPower(p);
  }
}

function collectPower(p: Power) {
  flash(); vibrate(40);
  if (p.kind === 'magnet') { audio.buy(); B.magnet = MAGNET_TIME; pop('PENNY MAGNET!', 'plus'); }
  else if (p.kind === 'home') {
    // a lost thing on its way home. Somebody upstairs has gone looking for it, so up it goes, and she goes with it.
    B.rush = HOME_TIME; hold = null; gum = false;
    startRide(p.home ?? 'kite'); meet('home');
    pop('HOLD ON!', 'super', { x: VW() / 2, y: window.innerHeight * 0.3 });
    audio.homeHum(); shake = 0.2;
  }
  else { audio.buy(); B.rush = RUSH_TIME; pop(BDAY ? 'WHOOSH!' : 'ROCKET RUSH!', 'super', { x: VW() / 2, y: window.innerHeight * 0.3 }); audio.dive(); shake = 0.3; }
}

// The comb (a ladder) and Grandpa's car keys (not yet).
function lostThings() {
  if (!hold && B.rush <= 0 && B.hurt <= 0 && B.vy < 12) for (const c of level.combs) {
    if (Math.abs(B.x - c.x) < 0.62 && B.y > c.y - 0.5 && B.y < c.y + c.h - 0.6) { hold = { kind: 'comb', t: 0, c, n: -99 }; slip = 0; show(ui.hint, false); gum = false; pound = false; meet('comb'); bob.play('jump', 0.08); break; }
  }
  for (const k of level.keys) {
    if (!k.alive) continue;
    const kx = k.x + 14 * Math.sin(Math.sin(k.t * 1.25) * 0.065), ky = k.y - 0.4;
    if (Math.abs(kx - B.x) < 0.75 && Math.abs(ky - (B.y + 0.7)) < 0.95) {
      // they jingle, drop a little change and slip away
      k.alive = false; meet('carkeys');
      audio.jingle(); audio.silver(10); collect(10, true); vibrate(20);
      pop('NOT YET', 'find', toScreen(kx, ky + 1.1));
      particles.emit(kx, ky, 0, 14, { color: [0xdde3ec, 0xf0c060, 0xffffff], speed: 3.5, size: 0.08, life: 0.6 });
    }
  }
}

// ---------------------------------------------------------------- autopilot (for testing/screenshots)
function autopilotStep() {
  if (state !== 'play') return;
  // aim for the highest seat this bounce can still come down on (a plain bounce, nothing else)
  const apex = B.y + (B.vy > 0 ? (B.vy * B.vy) / (2 * G) : 0);
  let goal: Platform | null = null;
  for (const p of level.platforms) if (!p.broken && p.y < apex - 0.3 && (!goal || p.y > goal.y)) goal = p;
  if (goal) {
    const tt = (B.vy + Math.sqrt(Math.max(0, B.vy * B.vy + 2 * G * (B.y - goal.y)))) / G;   // time until she is back down at its height
    B.steer = THREE.MathUtils.clamp((goal.x + (goal.type === 'moving' ? goal.vx * tt * 0.6 : 0) - B.x) * 3, -1, 1);
  }
  // a comb is a ladder: when its top is higher than any seat she can reach, go and grab it
  for (const c of level.combs) if (c.y - 0.3 < apex && c.y + c.h > B.y + 1 && (!goal || c.y + c.h > goal.y + 0.5)) B.steer = THREE.MathUtils.clamp((c.x - B.x) * 3, -1, 1);
  if (level.hazards.some((h) => h.alive && Math.hypot(h.x - B.x, hazY(h) - B.y - 0.7) < KICK_R * 0.8)) kick();
}

// ---------------------------------------------------------------- simulation
function step(dt: number) {
  if (state === 'intro') { introStage?.update(dt, introPlayer!); introPlayer?.update(dt); return; }
  time += dt;
  if (state === 'title' || state === 'skins') {
    bob.idle = true;
    B.y = Math.sin(time * 1.6) * 0.04;
    startCloud.position.y = -0.62 + B.y;
    startCloud.rotation.y = BDAY ? 0 : Math.sin(time * 0.4) * 0.15;
    bob.twirl = state === 'skins' ? bob.twirl + dt * 0.9 : Math.sin(time * 0.7) * 0.35;
    if (BDAY) {
      kids[0].twirl = 0.3 + Math.sin(time * 0.5) * 0.1;   // Keira turns toward her sister
      kids[1].twirl = -0.2 + Math.sin(time * 0.8) * 0.1;
      (kids[1] as Kid).splits = false;  // Mila just hangs out on the couch now
      for (let i = 0; i < 2; i++) titleZ[i] += ((i === heroSel ? 0.22 : -0.12) - titleZ[i]) * Math.min(1, dt * 6);   // whoever is picked steps forward
      // they're bouncing on the couch, like they were told not to. Keira keeps exact time;
      // Mila goes higher, never quite on the beat, and throws in a flip when she's the one picked.
      for (let i = 0; i < 2; i++) {
        const t = hop[i], k = kids[i] as any, sel = i === heroSel;
        k.soft = true;
        if (k.pose !== 'jump') k.play('jump', 0.3);
        if (t.wait > 0) {
          // on the cushion: she sinks in, knees giving, and the cushion pushes her back out.
          // Her speed runs smoothly from coming down to going up, so nothing snaps.
          t.wait -= dt;
          const ph = 1 - Math.max(0, t.wait) / t.contact, sn = Math.sin(Math.PI * ph);
          t.y = -0.05 * sn * t.depth;
          k.crouchOv = sn * t.depth * 0.7;
          k.airVy = (-t.vIn + (t.next + t.vIn) * ph) * 1.6;
          if (t.wait <= 0) { t.y = 0; t.vy = t.v0 = t.next; t.n++; t.flip = i === 1 && sel && t.n % 4 === 0; }
        } else {
          t.vy -= HOP_G * dt; t.y += t.vy * dt;
          if (t.flip) { const T = 2 * t.v0 / HOP_G, u = THREE.MathUtils.clamp((t.v0 - t.vy) / HOP_G / T, 0, 1), e2 = u * u * (3 - 2 * u); k.spin = -e2 * Math.PI * 2; }
          k.crouchOv = 0;
          k.airVy = t.vy * 1.6;
          if (t.y <= 0 && t.vy < 0) {
            t.vIn = -t.vy; t.y = 0; t.vy = 0; t.flip = false; k.spin = 0;
            // Keira keeps steady time; Mila goes higher and never does the same bounce twice
            t.next = i ? (sel ? 5.6 : 4.3) + Math.random() * 0.7 + (sel && (t.n + 1) % 4 === 0 ? 0.9 : 0) : (sel ? 4.5 : 3.6) + Math.random() * 0.15;
            t.contact = i ? 0.2 + Math.random() * 0.05 : 0.25;
            t.depth = THREE.MathUtils.clamp(t.vIn / 5, 0.6, 1.25);
            t.wait = t.contact;
            if (state === 'title') particles.emit(TITLE_X[i], B.y + 0.02, 0.2, 4, { color: [0xf3d9d2, 0xffffff], speed: 0.9, size: 0.05, life: 0.4 });
          }
        }
      }
      pug.twirl = 0.1; (pug as Pug).napping = true;   // George, if adopted, naps in front of the girls
      if (companion === 'george' && state === 'title' && Math.floor(time / 1.6) !== Math.floor((time - dt) / 1.6)) pop('z', 'zzz', toScreen(PUG_TITLE.x + 0.15, B.y + 0.55, PUG_TITLE.z));
      // glowing spores drifting up out of the cloud
      if (Math.random() < 0.08) particles.emit((Math.random() - 0.5) * 5, -0.5, (Math.random() - 0.5) * 2, 1, { color: [0x5fffe0, 0xffc66b, 0xb48cff], speed: 0.3, up: 0.4, size: 0.045, life: 5, g: -0.12 });
    }
  }

  if (state === 'launch') {
    launchT += dt;
    bob.idle = false;
    if (launchT < 0.35) { bob.play('crouch', 0.1); bob.thrust = BDAY ? 0 : (launchT / 0.35) * 0.5; bob.twirl *= 0.85; }
    else {
      state = 'play';
      B.vy = 19;
      bob.kick(-8);
      if (BDAY) {
        // a big bounce off the sofa springs
        bob.play('jump', 0.05); audio.spring(); shake = 0.2;
        particles.emit(B.x, 0, 0, 16, { color: [0xf3d9d2, 0xffffff, 0xe8c8a0], speed: 3.5, up: 1, size: 0.12, life: 0.5, grow: 1, spread: 1.6 });
      } else {
        bob.thrust = 1.3; bob.play('boost', 0.05); B.boostTrail = 0.6;
        audio.boost(); flash(); shake = 0.3;
        particles.emit(0, 0, 0, 30, { color: [0xffffff, 0xffe8f6, 0xdff6ff], speed: 6, up: 0, size: 0.3, life: 0.8, grow: 2 });
      }
      show(ui.hud, true); show($('wallet'), false);
      if (teamEl) { show(teamEl, true); setTeamUi(); }
      camBlendTarget = 1;
    }
  }

  if (state === 'play' || state === 'over') {
    // steering
    if (state === 'play') {
      if (autopilot) autopilotStep();
      const kd = (keys['ArrowRight'] || keys['KeyD'] ? 1 : 0) - (keys['ArrowLeft'] || keys['KeyA'] ? 1 : 0);
      let want = 0;
      if (kd) want = kd;
      else if (tilt.active) {
        const g = tilt.gamma - tilt.zero;   // lean away from how the phone was held at the start
        want = tilt.calib > 0 || Math.abs(g) < 2 ? 0 : THREE.MathUtils.clamp((g - Math.sign(g) * 2) / TILT_FULL, -1, 1);
      } else if (autopilot) want = B.steer;
      if (curse.kind === 'mirror') { want = -want; B.dragDX = -B.dragDX; }
      if (stuck > 0) { want *= 0.4; B.dragDX *= 0.4; }   // gum on her shoe
      if (B.dragDX !== 0) {
        B.x += B.dragDX;
        B.vx = THREE.MathUtils.clamp(B.dragDX / dt, -STEER_MAX, STEER_MAX) * 0.5 + B.vx * 0.5;
        B.dragDX = 0;
      } else {
        B.vx += (want * STEER_MAX - B.vx) * Math.min(1, dt * (10 - ICE * slip));   // off a snowy seat she is slow to turn and slow to stop
        B.x += B.vx * dt;
      }
      if (BDAY) B.x += weather.update(dt, { m: maxY * METERS, camY, halfH, halfW: halfH * camera.aspect, on: true, held: !!hold || B.rush > 0, x: B.x, y: B.y, reach: playHalfW, inset: Math.max(0, 210 / window.innerHeight * halfH - 2), seats: level.platforms });
      // wrap-around: out one side, in the other
      if (B.x > wrapW) { B.x -= wrapW * 2; wrapFx(); }
      else if (B.x < -wrapW) { B.x += wrapW * 2; wrapFx(); }
    }
    if (BDAY && state === 'play' && weather.warm.letGo && !hold && B.rush <= 0) safeSeat(Math.max(0, B.vy));
    const prevY = B.y;
    justLanded = false;
    if (hold) holdStep(dt);
    else {
      if (B.float > 0) {
        B.float -= dt;
        B.vy = Math.max(B.vy - G * 0.25 * dt, -1.5);
        if (B.float <= 0) { bubble.visible = false; audio.pop(); particles.emit(B.x, B.y + 0.7, 0, 18, { color: [0xff7fc8, 0xffc2e4, 0xffffff], speed: 5, size: 0.1, life: 0.5 }); }
      } else { const g = G * (curse.kind === 'floaty' ? 0.55 : 1); B.vy -= reachG(g) * dt; if (BDAY && weather.warm.lift && state === 'play' && B.vy < WARM) B.vy = Math.min(WARM, B.vy + 62 * dt); }
      B.y += B.vy * dt;
    }

    if (state === 'play') {
      if (B.vy < 0 && B.rush <= 0) {
        for (const p of level.platforms) {
          if (p.broken) continue;
          const top = p.y + PLAT_H / 2;
          if (prevY >= top - 0.02 && B.y <= top && Math.abs(B.x - p.x) < p.w / 2 + 0.28) { land(p); break; }
        }
        // just past the end of a seat is a fingertip save, not a miss
        if (BDAY && !justLanded) for (const p of level.platforms) {
          if (p.broken) continue;
          const top = p.y + PLAT_H / 2, dx = B.x - p.x;
          if (prevY >= top - 0.02 && B.y <= top && Math.abs(dx) < p.w / 2 + 0.28 + EDGE) { edgeSave(p, Math.sign(dx) || 1); break; }
        }
        // the start cloud is a trampoline until you leave it behind
        if (startCloud.visible && prevY >= -0.02 && B.y <= 0 && Math.abs(B.x) < 1.6) {
          B.y = 0; B.vy = BOUNCE + 2; bob.kick(9); audio.boing(0.8); refill(); setTeamUi();
        }
      }
      hazardsAndPowers(dt);
      if (BDAY) lostThings();
      // pennies, dimes and quarters (the magnet pulls them in)
      for (const b of level.bolts) {
        if (!b.alive) continue;
        if (B.magnet > 0) {
          const dx = B.x - b.x, dy = B.y + 0.7 - b.y, d = Math.hypot(dx, dy);
          if (d < 5) { b.vx = 0; b.x += (dx / d) * dt * 14; b.y += (dy / d) * dt * 14; }
        }
        if (Math.abs(b.x - B.x) < 0.6 && Math.abs(b.y - (B.y + 0.6)) < 0.8) {
          b.alive = false; pickCoin(b);
        }
      }
      // couch finds
      for (const f of level.finds) {
        if (!f.alive || Math.abs(f.x - B.x) > 0.7 || Math.abs(f.y - (B.y + 0.7)) > 0.9) continue;
        f.alive = false;
        runFinds.push(f.def.id); book.see(f.def.id); if (f.def.id === 'key') keySync();
        if (SPECIAL.includes(f.def.id)) { level.have.add(f.def.id); tapeMarks(); }
        audio.magic(); vibrate(25);
        gotIt(f.def.id, toScreen(f.x, f.y));
        particles.emit(f.x, f.y, 0, 18, { color: [0xffe0a0, 0xffffff, 0xc8b4ff], speed: 4, size: 0.09, life: 0.6 });
      }
      maxY = Math.max(maxY, B.y);
      const m = maxY * METERS;
      if (m * FT >= nextMilestone) { audio.milestone(); if (!ZONES.some((z) => feet(z.m) === nextMilestone)) pop(`${comma(nextMilestone)} ft!`, 'milestone', { x: VW() / 2, y: window.innerHeight * 0.25 }); nextMilestone += 250; }
      if (B.y < camY - halfH - 1.2) gameOver();
      else if (m >= TOP_M && level.cap < Infinity) startTop();
      // air pose
      bob.idle = false;
      (bob as any).hang = BDAY && B.rush > 0 ? 1 : 0;
      if (B.rush > 0) bob.play(BDAY ? 'jump' : 'boost', 0.1); else if (bob.busy('flip')) { /* let the somersault finish */ } else if (B.vy < -3) bob.play('fall', 0.2); else if (B.vy > 1 && bob.pose !== 'boost') bob.play('jump', 0.12);
      bob.lean = THREE.MathUtils.clamp(B.vx / STEER_MAX, -1, 1);
      bob.twirl += (B.vx * 0.06 - bob.twirl) * Math.min(1, dt * 8);
    } else {
      // game over: tumble away
      overT += dt;
      bob.spin += dt * 5;
      bob.play('fall', 0.2);
    }
    if (B.spinV) { bob.spin += B.spinV * dt; if (bob.spin >= Math.PI * 2) { bob.spin = 0; B.spinV = 0; } }
    camTargetY = Math.max(camTargetY, B.y + 2.6);
  }

  if (BDAY && state !== 'play') weather.update(dt, { m: 0, camY, halfH, halfW: halfH * camera.aspect, on: false, held: true, x: B.x, reach: playHalfW, inset: Math.max(0, 210 / window.innerHeight * halfH - 2), seats: level.platforms });   // it dies down when the climb stops
  if (state === 'top') topStep(dt);
  topDoor?.update(time);
  if (state === 'dive') {
    diveT += dt;
    const t = Math.min(1, diveT / DIVE_TIME);
    const u = t + 0.75 * Math.sin(2 * Math.PI * t) / (2 * Math.PI); // fast at the ends, slow-mo in the middle
    const e = THREE.MathUtils.clamp(u, 0, 1);
    const ease = e * e * (3 - 2 * e);
    B.x = THREE.MathUtils.lerp(dive.x0, 0, ease);
    B.y = dive.y0 + DIVE_RISE * ease;
    B.z = Math.sin(Math.PI * t) * 7.0;
    B.vx = 0;
    bob.idle = false;
    if (BDAY) bob.play('jump', 0.1); else { bob.play('boost', 0.1); bob.thrust = 1.1; }
    bob.twirl = t * Math.PI * 4;
    bob.spin = Math.sin(Math.PI * t) * -0.25;
    fovKick = Math.sin(Math.PI * t) * 12;
    if (BDAY) {
      // lifted on warm air from far below: dust and old pennies swirl up around her
      if (Math.random() < 0.75) { const a = time * 9, r = 0.7 + Math.random() * 0.5; particles.emit(B.x + Math.cos(a) * r, B.y + Math.random() * 1.4 - 0.4, B.z + Math.sin(a) * r, 1, { color: [0xffd9a0, 0xfff3d0, 0xe08a4f, 0xffffff], speed: 0.8, up: 4, size: 0.085, life: 0.7, grow: 0.3 }); }
    } else if (Math.random() < 0.6) particles.emit(B.x, B.y, B.z, 2, { color: [0xff7a1a, 0xffd23f, 0xff4fa3, 0x2fd4ff], speed: 1.6, up: -3, size: 0.09, life: 0.5, grow: 0.6 });
    for (const b of level.bolts) {
      if (b.alive && b.y < B.y + 2) { b.alive = false; pickCoin(b); }
    }
    maxY = Math.max(maxY, B.y);
    camTargetY = Math.max(camTargetY, B.y + 2.6);
    if (t >= 1) {
      state = 'play'; B.z = 0; B.vy = 11; refill(); setTeamUi(); bob.spin = 0; bob.twirl = 0; fovKick = 0; safeSeat(11);
      bob.kick(-5);
      shake = 0.2;
    }
  }

  // rocket trail
  if (B.boostTrail > 0) {
    B.boostTrail -= dt;
    bob.thrust = Math.max(bob.thrust, 0.8);
    particles.emit(B.x, B.y - 0.1, B.z, 2, { color: isMila() ? [0xff5fb8, 0xffc2e4, 0xffffff] : isKeira() ? [0xb36bff, 0xffd23f, 0x9ff3ff] : [0xff7a1a, 0xffd23f, 0xffffff], speed: 1.2, up: -4, size: isKeira() ? 0.07 : 0.14, life: 0.35, grow: 0.5 });
  }
  if (boltComboT > 0) { boltComboT -= dt; if (boltComboT <= 0) boltCombo = 0; }

  // the start cloud drifts away once the run is underway
  if (state === 'play' && startCloud.visible && camY > 9) {
    startCloud.position.y -= dt * 3;
    if (startCloud.position.y < camY - halfH - 6) startCloud.visible = false;
  }

  level.target.x = B.x; level.target.y = B.y; level.target.flame = Math.max(0, level.target.flame - dt);
  level.update(dt, time);
  // spawn pop-in for the intro platforms
  for (const p of level.platforms) {
    const born = (p as any).born;
    if (born !== undefined) {
      const a = born + dt; (p as any).born = a;
      const t = THREE.MathUtils.clamp(a / 0.35, 0, 1);
      const s = t <= 0 ? 0.001 : 1 + 2.7 * Math.pow(t - 1, 3) + 1.7 * Math.pow(t - 1, 2); // ease out back
      p.group.scale.setScalar(Math.max(0.001, s));
      if (t >= 1) { delete (p as any).born; p.group.scale.setScalar(1); }
    }
  }
  for (const b of level.bolts) if (b.m.scale.x < 1) b.m.scale.setScalar(Math.min(1, b.m.scale.x + dt * 2.5));

  if (state === 'play' || state === 'dive') {
    level.fill(camY + halfH + 14);
    level.cull(camY - halfH - 3);
  }

  bob.update(dt);
  if (BDAY && (state === 'title' || state === 'skins')) {
    for (const [i, k] of kids.entries()) { if (k !== bob) k.update(dt); k.root.position.set(TITLE_X[i], B.y + TITLE_Y[i] + (hop[i]?.y ?? 0), TITLE_Z[i] + (titleZ[i] ?? 0)); }
    pug.update(dt); pug.root.position.set(PUG_TITLE.x, B.y + PUG_TITLE.y, PUG_TITLE.z);
  } else {
    // Landing: she stays folded on the cushion for a few hundredths of a second, then
    // springs up to where the simulation already is. Only what is drawn lags; the physics doesn't.
    landT += dt; edgeDX *= Math.exp(-dt * 22);
    let dy = 0;
    if (state === 'play' && landT < 0.5 && B.y > landTop) {
      const HOLD = 0.055;
      if (landT < HOLD) { dy = landTop - 0.05 * (landT / HOLD) - B.y; landD = -dy; }
      else dy = -landD * Math.exp(-(landT - HOLD) * 15);
    }
    bob.root.position.set(B.x + edgeDX, B.y + dy, B.z);
    (bob as any).airVy = state === 'play' ? (hold?.kind === 'comb' ? 11 : hold ? -2 : landT < 0.055 ? 0 : B.vy) : state === 'dive' && BDAY ? 13 : null;
  }
  if (BDAY) updateRide(dt);
  if (BDAY) {
    updateCompanions(dt);
    if (bubble.visible) {
      bubble.position.set(B.x, B.y + 0.75, B.z);
      bubble.scale.setScalar(Math.min(1, bubble.scale.x + dt * 5) * (1 + Math.sin(time * 12) * 0.03));
    }
    if (zzzT > 0) {
      zzzT -= dt;
      if (Math.floor(zzzT * 5) !== Math.floor((zzzT + dt) * 5)) pop('z', 'zzz', toScreen(B.x + 0.3 + Math.random() * 0.3, B.y + 0.8));
    }
    if (spellT > 0) {
      spellT -= dt;
      const t = 1 - spellT / 0.2;
      spellRing.position.set(B.x, B.y + 0.7, 0.1);
      spellRing.scale.setScalar(KICK_R * (0.7 + 0.3 * (1 - (1 - t) * (1 - t))));   // snaps out to exactly the kick's reach
      (spellRing.material as THREE.MeshBasicMaterial).opacity = (1 - t) * 0.75;
      spellRing.rotation.z += dt * 3;
    } else (spellRing.material as THREE.MeshBasicMaterial).opacity = 0;
  }
  if (surprise) {
    surprise.update(dt, { ft: maxY * METERS * FT, camY, halfH, halfW: halfH * camera.aspect, inset: Math.max(0, 210 / window.innerHeight * halfH - 2), on: state === 'play' || state === 'dive', x: B.x, y: B.y });
    shake = Math.max(shake, surprise.quake * 0.55);
    if (surprise.dust > 0 && Math.random() < dt * 70) particles.emit((Math.random() * 2 - 1) * halfH * camera.aspect, camY + halfH + 0.5, Math.random() * 1.6 - 0.6, 1, { color: [0x8a6c48, 0x5e4a38, 0xa08562], speed: 0.9, up: -2.5, size: 0.06, life: 2.4, g: 5 });
  }
  if (BDAY && (state === 'play' || state === 'dive' || state === 'over')) updateGaze(dt);
  if (state === 'play' || state === 'dive') bob.root.visible = !(B.hurt > 0 && Math.floor(time * 20) % 2 === 0);
  particles.update(dt);
}

// ---------------------------------------------------------------- companions
function updateCompanions(dt: number) {
  const onTitle = state === 'title' || state === 'skins';
  const hr = bob.root;
  const face = B.vx >= 0 ? 1 : -1;
  // the owl: perches over the girls on the title, then flies beside you and fetches pennies
  owl.visible = companion === 'owl' && state !== 'loading';
  if (owl.visible) {
    let ox = onTitle ? TITLE_X[0] - 0.55 : hr.position.x - face * 0.8;
    let oy = (onTitle ? B.y + 1.75 : hr.position.y + 1.5) + Math.sin(time * 3) * 0.1;
    let speed = 5;
    if (state === 'play') {
      owlFetch.cd -= dt;
      const t = owlFetch.target;
      if (t && t.alive) {
        ox = t.x; oy = t.y; speed = 9;
        if (Math.hypot(owl.position.x - t.x, owl.position.y - t.y) < 0.35) {
          t.alive = false; pickCoin(t); owlFetch.target = null; owlFetch.cd = 0.5;
        }
      } else if (owlFetch.cd <= 0) {
        owlFetch.target = null;
        let best = 3.2;
        for (const bt of level.bolts) { const d = Math.hypot(bt.x - B.x, bt.y - B.y - 0.7); if (bt.alive && d < best) { best = d; owlFetch.target = bt; } }
        owlFetch.cd = owlFetch.target ? 0 : 0.3;
      }
    } else owlFetch.target = null;
    owl.position.x += (ox - owl.position.x) * Math.min(1, dt * speed);
    owl.position.y += (oy - owl.position.y) * Math.min(1, dt * (speed + 1));
    owl.position.z = 0.2;
    const flap = Math.sin(time * 18) * 0.6;
    owl.getObjectByName('wingL')!.rotation.z = flap; owl.getObjectByName('wingR')!.rotation.z = -flap;
    owl.rotation.y = Math.sin(time * 0.7) * 0.4;
  }
  // George: bobs along beside you and slurps up any change he passes
  if (!onTitle) {
    pug.root.visible = companion === 'george' && (state === 'play' || state === 'dive' || state === 'launch' || state === 'over');
    if (pug.root.visible) {
      const tx = pound ? hr.position.x + 0.35 : hr.position.x - face * 0.85;
      const ty = pound ? hr.position.y + 0.6 : hr.position.y + 0.25 + Math.sin(time * 2.4) * 0.12;
      const k = Math.min(1, dt * (pound ? 20 : 4));
      pug.root.position.x += (tx - pug.root.position.x) * k;
      pug.root.position.y += (ty - pug.root.position.y) * k;
      pug.root.position.z = hr.position.z + 0.3;
      pug.idle = false; pug.lean = THREE.MathUtils.clamp(B.vx / STEER_MAX, -1, 1) * 0.6;
      pug.twirl += (face * 0.5 - pug.twirl) * Math.min(1, dt * 4);
      if (!BDAY) pug.thrust = Math.max(pug.thrust, state === 'play' ? 0.45 : 0);
      pug.play(pound ? 'fall' : B.vy > 1 ? 'jump' : 'fall', 0.2);
      pug.update(dt);
      if (state === 'play') for (const bt of level.bolts) if (bt.alive && Math.abs(bt.x - pug.root.position.x) < 0.5 && Math.abs(bt.y - pug.root.position.y - 0.3) < 0.5) {
        bt.alive = false; pickCoin(bt);
        if (Math.random() < 0.3) pop('SLURP', 'zzz', toScreen(pug.root.position.x, pug.root.position.y + 0.9));
      }
    }
  }
}

// ---------------------------------------------------------------- camera & background
let zoneIdx = 0;
function updateCamera(dt: number) {
  camY += (camTargetY - camY) * (1 - Math.exp(-dt * 6));
  camBlend += (camBlendTarget - camBlend) * Math.min(1, dt * 2.6);
  const narrow = camera.aspect < 0.8;
  // title pose: close on Bob and his cloud; play pose: pulled back, following the climb
  // the home screen's cards sit low, so the couch and the girls are framed in the upper half
  const tPos = new THREE.Vector3(0, narrow && BDAY ? 1.5 : 1.75, (narrow ? (BDAY ? 5.0 : 6.6) : 5.4) * 55 / FOV * 1.02);
  const tLook = new THREE.Vector3(0, narrow ? (BDAY ? 1.38 : 1.55) : 1.15, 0);
  if (state === 'skins') { tPos.set(0, 1.1, (narrow ? 4.6 : 3.8) * 55 / FOV * 0.92); tLook.set(0, narrow ? 0.35 : 0.65, 0); }
  const pPos = new THREE.Vector3(0, camY + 0.5, CAM_DIST);
  const pLook = new THREE.Vector3(0, camY, 0);
  const e = camBlend * camBlend * (3 - 2 * camBlend);
  camera.position.lerpVectors(tPos, pPos, e);
  const look = new THREE.Vector3().lerpVectors(tLook, pLook, e);
  shake *= Math.exp(-dt * 9);
  const sh = shake * 0.45;   // softer shake: it read as twitchy on phones
  camera.position.x += Math.sin(time * 47) * sh;
  camera.position.y += Math.sin(time * 39 + 1) * sh;
  camera.lookAt(look);
  camera.fov = FOV + fovKick * 0.6;
  camera.updateProjectionMatrix();

  sky.mesh.position.copy(camera.position);
  stars.position.copy(camera.position);
  const alt = Math.max(0, camY * METERS);
  sky.setAltitude(alt);
  (stars.material as THREE.PointsMaterial).opacity = THREE.MathUtils.clamp((alt - 450) / 400, BDAY ? 0.55 : 0, 1);
  if (scene.fog) (scene.fog as THREE.Fog).color.copy((sky.mesh.material as THREE.ShaderMaterial).uniforms.mid.value);

  scenery.update(dt, camY, alt, time, B.x);
  for (const p of portals) { p.position.set(p.userData.side * wrapW, camY, 0); (p.material as THREE.MeshBasicMaterial).opacity = 0.55 + Math.sin(time * 6) * 0.2; }
  if (couchWall) {
    // the buttoned fabric wall slides past slowly: it's far away
    couchWall.wall.position.set(camera.position.x * 0.9, camY, -48);
    couchWall.tex.offset.y = (camY * 0.12) / couchWall.tileH;
    const z = zoneAt(alt);
    couchWall.mat.color.copy(z.color); surprise?.tint(couchWall.mat.color);
    if (z.index !== zoneIdx) {
      if (z.index > zoneIdx && state === 'play') pop(z.name.toUpperCase(), 'zone', { x: VW() / 2, y: window.innerHeight * 0.3 });
      zoneIdx = z.index;
    }
  }
  for (const c of bgClouds) {
    if (c.position.y < camY - 30) c.position.y += 70 + Math.random() * 10;
    if (c.position.y > camY + 45) c.position.y -= 70;
    c.position.x += dt * 0.15 * (c.position.z > 0 ? 3 : 1);
    if (c.position.x > 20) c.position.x = -20;
  }
}

// ---- the next thing up (Luke 2026-11-30): one small label on the yellow tape, at the right, naming the next special
// thing above her and where it starts, like "Brass Key 400+". Once she is past it, it shows the one after.
// Silver dimes, quarters, and each one-of-a-kind find the house has not got yet. Bertram's key, once he has asked, stays
// up past 400 m until she has it (it waits on the next free seat).
const nextEl = document.createElement('div'); nextEl.id = 'nextUp';
if (BDAY) ui.hud.prepend(nextEl);
const NEXT_NAME: Record<string, string> = { sock: 'Odd Sock', earring: 'Earring', pick: 'Guitar Pick', die: 'Die', jigsaw: 'Jigsaw', remote: 'TV Remote', key: 'Brass Key' };
const coinPic = (v: 10 | 25) => `<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="${v === 25 ? 10.5 : 8.5}" fill="#d9dde2" stroke="#3a2206" stroke-width="1.6"/><circle cx="12" cy="12" r="${v === 25 ? 7.6 : 6}" fill="none" stroke="#9aa1aa" stroke-width=".8"/><text x="12" y="15.2" text-anchor="middle" font-size="${v === 25 ? 9 : 8}" font-family="Alfa Slab One,serif" fill="#3a2206">${v}</text></svg>`;
let upList: { m: number; name: string; pic: string }[] = [], upShown = '?';
function tapeMarks() {
  if (!BDAY) return;
  book.pic('sock');   // draw the little pictures now, before the climb, never in the middle of a jump
  upList = [{ m: 16, name: 'Dime', pic: coinPic(10) }, { m: 40, name: 'Quarter', pic: coinPic(25) }];
  for (const f of FINDS) {
    if (!SPECIAL.includes(f.id) || level.have.has(f.id) || (f.id === 'key' && level.keyDone)) continue;
    const p = book.pic(f.id);
    upList.push({ m: f.minM, name: NEXT_NAME[f.id] ?? f.name, pic: p ? `<img src="${p}" alt=""${f.id === 'key' ? ' class="keypic"' : ''}>` : '' });
  }
  upList.sort((a, b) => a.m - b.m);
  upShown = '?';
}
function tapeUpdate() {
  if (!BDAY) return;
  const cur = maxY * METERS, next = upList.find((u) => u.m > cur) ?? (level.wantKey ? upList.find((u) => u.name === NEXT_NAME.key) : undefined), key = next ? next.name + next.m : '';
  if (key === upShown) return;
  upShown = key;
  nextEl.style.display = next ? '' : 'none';
  // where there is no room beside the height, the name goes: the picture and the number say it
  if (next) { nextEl.innerHTML = `${next.pic}<span><b>${next.name} </b>${ftFrom(next.m)}+</span>`; nextEl.classList.remove('flip', 'slim');
    if (nextEl.offsetWidth + 14 > VW() / 2 - (next.m * FT > 900 ? 64 : 52)) nextEl.classList.add('slim'); nextEl.classList.add('flip'); }
}

let highShown = -1;
function updateHud() {
  if (state === 'play' || state === 'dive') {
    const high = Math.floor(maxY * METERS * FT); if (high !== highShown) { highShown = high; ui.height.textContent = comma(high); }
    tapeUpdate();
    if (BDAY) { const p = purse.have(); for (const k of purse.KINDS) { const el = chips[k].lastElementChild!, t = String(p[k] - inAir[k]); if (el.textContent !== t) el.textContent = t; } }
    else ui.hudBolts.textContent = String(runBolts);
    ui.boostPip.classList.toggle('ready', B.boostReady || B.rush > 0);
    ui.boostPip.classList.toggle('fx', B.rush > 0 || B.magnet > 0);
    if (curseEl) { show(curseEl, curse.t > 0); if (curse.t > 0) curseEl.textContent = 'CURSED: ' + CURSE_NAMES[curse.kind as Curse].replace('!', '') + ' ' + Math.ceil(curse.t); }
    const pip = BDAY ? (B.rush > 0 ? 'HOLD ON!' : B.magnet > 0 ? `MAGNET ${Math.ceil(B.magnet)}` : '')
      : B.rush > 0 ? 'ROCKET RUSH!' : B.magnet > 0 ? `MAGNET ${Math.ceil(B.magnet)}` : B.boostReady ? 'ROCKET READY' : 'RECHARGING…';
    if (ui.boostPip.textContent !== pip) ui.boostPip.textContent = pip;
    if (comboEl) {
      show(comboEl, combo > 0);
      if (combo > 0) { comboEl.firstElementChild!.textContent = 'x' + mult(); (comboEl.lastElementChild as HTMLElement).style.width = (comboT / COMBO_TIME * 100).toFixed(1) + '%'; }
    }
  }
}

// ---------------------------------------------------------------- the first-visit story
let introStage: ReturnType<typeof makeCouchIntro> | null = null;
let introPlayer: IntroPlayer | null = null;
function startIntro() {
  state = 'intro';
  show(ui.title, false); show(ui.menu, false); show($('wallet'), false);
  const sounds: Record<string, () => void> = {
    drift: () => audio.whoosh(), land: () => audio.boing(0.55), blink: () => audio.blip(990), boing: () => audio.boing(1.5),
    glow: () => audio.magic(), leap: () => audio.swish(), keira: () => audio.blip(520), mila: () => audio.blip(700),
  };
  introStage = makeCouchIntro([kids[0] as CastHero, kids[1] as CastHero], scene.environment, (s) => sounds[s]?.());
  introPlayer = new IntroPlayer(couchIntro(houseKnows('topDoor'), houseKnows('hoursTold')), introStage.host, () => {
    markIntroSeen(COUCH_INTRO.id);
    introStage!.end();
    for (const k of kids) scene.add(k.root);
    const p = introPlayer!; introStage = null; introPlayer = null;
    toTitle();
    p.dispose(0.7);
  });
}

// ---------------------------------------------------------------- main loop
let last = performance.now();
const STEP = 1 / 120;
function frame(now: number) {
  requestAnimationFrame(frame);
  if (state === 'play' && !paused) sharp.frame(now - last);
  let dt = Math.max(0, Math.min(0.1, (now - last) / 1000));   // never backwards: the first frame can be stamped just before the loading ended
  last = now;
  if (state === 'loading') return;
  if (paused) dt = 0;
  // split the frame into equal substeps (about 1/120 s each) so motion is exactly
  // proportional to frame time: no fixed-step aliasing, which shows as judder on phones
  if (dt > 0) {
    const n = Math.min(12, Math.ceil(dt / STEP));
    for (let i = 0; i < n; i++) step(dt / n);
  }
  if (state === 'intro' && introStage) { introStage.render(renderer, VW(), window.innerHeight); return; }
  updateCamera(dt);
  updateHud();
  if (useBloom) composer.render(); else draw();
}

// Draw one of everything before the first jump, behind the loading screen, so nothing stutters the first time it shows up
// mid-climb. Really drawn, not just compiled: an iPhone leaves the last of the work until a thing is first drawn.
// Anything new that can appear in a climb belongs in here. tools/couch-round/warm.cjs says if something was missed.
// (The number of lights must never change either: every shader is built for that number, so one more or less rebuilds them all.)
function warm() {
  if (!BDAY) { renderer.compile(scene, camera); return; }
  const kit = new THREE.Group(), undo: (() => void)[] = [];
  try {
    const seat = makePlatform('normal', 0, 0, 1.6, 0), r: [number, number] = [-1, 1];
    const add = (o?: THREE.Object3D) => { if (o) kit.add(o); };
    for (const w of [1.5, 2.2]) for (let i = 0; i < 10; i++) add(makeFurniture('normal', 0, 0, w, i).group);
    for (const t of ['moving', 'crumble', 'spring', 'star', 'boostgap'] as const) add(makeFurniture(t, 0, 0, 1.6, 1).group);
    for (const [l, t] of [['kernel', 'popcorn'], ['puff', 'crumble'], ['fork', 'fork'], ['spoon', 'spoon'], ['remote', 'normal'], ['tray', 'normal'], ['card', 'moving'], ['bunny', 'bunny'], ['breath', 'star']] as const) add(makeThing(l, t, 0, 0, 1.6, 0).group);
    const pop = makeThing('kernel', 'popcorn', 0, 0, 0.85, 0); popKernel(pop); add(pop.group);
    for (const h of [makePeeper(0, 0, r), makePeeper(0, 0, r, true), makeMoth(0, 0, r), makeMoth(0, 0, r, true), makeLantern(0, 0, r), makeSnapper(seat), makeSockWorm(seat), makeLolly(seat), makeBall(0, 0, r), makeTeeth(0, 0, r)]) add(h.m);
    for (const e of BOOK_ENTRIES) add(e.make());                                  // every creature and every find
    for (const f of FINDS) add(makeFindMesh(f));
    for (const make of Object.values(BACK)) add(make());                          // the background
    for (const sd of [-1, 1]) add(frameSlat(sd));
    for (const v of [1, 10, 25] as const) add(makePenny(0, 0, v).m);
    add(makeGood('button', 0, 0).m); add(makeGood('thread', 0, 0).m); add(makeBrickMan(seat).m);
    add(makeComb(0, 0, 4.3, 1).m); add(makeKeys(0, 0).m); add(makePower('magnet', 0, 0, undefined, true).m);
    for (const k of HOME_KINDS) add(makePower('home', 0, 0, k, true).m);
    add(snowSample()); add(makeStatic(0, 0, 2).m); setGlow(1); add(halo('lure')); add(halo('ghost'));
    scene.add(kit);
    // everything shows for this one picture, wherever it is, and then goes back to how it was
    scene.traverse((o) => {
      const m = o as THREE.InstancedMesh, { visible, frustumCulled, count } = m;
      if ((o as THREE.Light).isLight) return;
      o.visible = true; o.frustumCulled = false; if (m.isInstancedMesh && !count) m.count = 1;
      undo.push(() => { o.visible = visible; o.frustumCulled = frustumCulled; if (m.isInstancedMesh) m.count = count; });
    });
    renderer.setScissorTest(true); renderer.setScissor(0, 0, 2, 2);   // two dots of it is enough, and quick
    draw();
    for (const t of [...sparkArt(), ...weather.storm.bolts]) renderer.initTexture(t);   // the sparks and the lightning swap between three pictures
  } catch (e) { console.warn('warm-up skipped', e); }
  for (const f of undo) f();
  renderer.setScissorTest(false); setGlow(0); drop(scene, kit);
}

// ---------------------------------------------------------------- boot
(async () => {
  try {
    if (BDAY) {
      // the studio's models; fall back to the code-built stand-ins if they fail to load
      try {
        const { KEIRA_GLB, MILA_GLB, GEORGE_GLB } = await import('./cast_glb');
        const cast = await Promise.all([KEIRA_GLB, MILA_GLB, GEORGE_GLB].map((u) => CastHero.load(u)));
        // one look for Mila here and in the house: no sunglasses. And nobody down the couch has rocket boots.
        for (const c of cast) {
          c.showRockets = false; c.flameLight.removeFromParent();   // and no rocket light: hiding a girl with one changed the number of lights, which rebuilt every shader as the climb began
          for (const [name, o] of Object.entries(c.nodes)) if (/_(shades|lenses|nozzles|jets|flame_[LR])$/.test(name)) o.visible = false;
        }
        // the player's own two kids, if they made them in the house (ship round 6b). Before they go on the hero layer, so the short cut goes with them
        meetBodies({ keira: cast[0].model!, mila: cast[1].model! });   // wardrobe round: either kid can wear the other's hair
        if (kidsMade()) {
          const crop = async (b: 'keira' | 'mila') => { const m = await import('./crop_glb'); return b === 'keira' ? m.CROP_KEIRA_GLB : m.CROP_MILA_GLB; };
          await Promise.all((['keira', 'mila'] as const).map((g, i) => applyLook(cast[i].model!, g, madeKids()[g], crop)));
        }
        kids = [cast[0], cast[1]]; pug = cast[2];
      } catch (e) {
        console.warn('cast models failed, using stand-ins', e);
        kids = [new Kid(KEIRA), new Kid(MILA)]; pug = new Pug();
      }
      for (const k of [...kids, pug]) { onHeroLayer(k.root); scene.add(k.root); }
      onHeroLayer(owl);
      scene.add(owl, bubble, spellRing);
      for (const k of HOME_KINDS) { const m = homeThing(k); m.visible = false; onHeroLayer(m); scene.add(m); rides[k] = m; }
      bob = kids[0];
    } else bob = await Bob.load(BOB_GLB);
  } catch (err) {
    ui.loading.textContent = 'Could not load Bob :( ' + String((err as any)?.message ?? err).slice(0, 120);
    console.error(err);
    return;
  }
  if (!BDAY) { onHeroLayer(bob.root); scene.add(bob.root); }
  bob.setPalette(save.skin);
  await fontsReady();
  toTitle();
  if (BDAY) book.pic('sock');   // the little pictures, now and not on the first GO
  warm();
  ui.loading.classList.add('hidden');
  last = performance.now();
  requestAnimationFrame(frame);
  // Coming down through the couch you land on the start screen, with whoever led the way picked.
  // The story of how they got here plays on the first visit (it used to play every time they came down from the house). One tap on Skip ends it.
  const heroQ = new URLSearchParams(location.search).get('hero');
  if (BDAY && FROM_HOUSE && (heroQ === 'keira' || heroQ === 'mila')) pickHero(heroQ === 'mila' ? 1 : 0, false);
  if (BDAY && kids[0] instanceof CastHero && (params.has('intro') || FROM_HOUSE || (!autopilot && !introSeen(COUCH_INTRO.id)))) startIntro();
  (window as any).__game = { scenery, weather, surprise, climbs, book, get daily() { return dailyRun; }, camera, gaze, curse, get combo() { return combo; }, hz: { makeBrickMan, makeGood, makePenny, makePeeper, makeMoth, makeSnapper, makeLantern, makeSockWorm, makeLolly, makeBall, makeTeeth, makeComb, makeKeys, makePower }, scene, get state() { return state; }, get kids() { return kids; }, play, boost, kick, audio, get kickCD() { return kickCD; }, B, openSkins, gameOver, startDive, level, collectPower, land, safeSeat, wayOn, nextUp, get edgeDX() { return edgeDX; }, get girl() { return bob; }, get slip() { return slip; }, get catching() { return catching; }, STAGE, renderer, get hold() { return hold; }, get ride() { return ride; }, get camY() { return camY; }, get maxY() { return maxY; }, get runBolts() { return runBolts; }, get runGoods() { return runGoods; }, purse, particles };
})();
