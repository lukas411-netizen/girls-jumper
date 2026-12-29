// the climb by height, 0 to 3,600 ft: who turns up where, the warm air, the four surprises, remembered climbs. Needs vite preview on 4173.
// node tools/couch-round/climb.cjs <folder for pictures> [one test]
const { open } = require('./lib.cjs'); const out = process.argv[2] || '/tmp';
const say = (n, ok, more = '') => { console.log(ok ? 'ok  ' : 'FAIL', n, more); if (!ok) process.exitCode = 1; };
const MEET = { crumb: 300, sock: 330, ball: 500, brick: 570, lolly: 640, moth: 1900, crayon: 1960, peeper: 2030, snapper: 3210, teeth: 3300, lantern: 3600 };
const testAt = async (page, k) => { await page.locator('#setBtn').click(); await page.locator(`#testRow [data-k=${k}]`).click(); await page.waitForFunction(() => __game.state === 'play'); };
// carry her up at a climber's pace and never let her fall
const carry = (page, ups = 6) => page.evaluate((ups) => { const g = __game; clearInterval(window.__up); window.__up = setInterval(() => { if (g.state !== 'play') return; g.B.hurt = 0; if (g.B.y < g.camY - 3.2) g.B.vy = 15.5; }, 30); void ups; }, ups);
const tests = {
  async meet() {
    const { browser, page, errors } = await open(''); await page.waitForFunction(() => __game.state === 'title');
    const r = await page.evaluate(() => {
      const L = __game.level, FT = 3.28084 * 2, first = {}, bands = {}, seeds = 40;
      for (let sd = 1; sd <= seeds; sd++) { let s = sd * 7919; L.reset(1.2); L.rand = () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
        for (let y = 40; y <= 640; y += 40) L.fill(y);
        const f = {}; for (const h of L.hazards) { const ft = h.y * FT; f[h.kind] = Math.min(f[h.kind] ?? 1e9, ft); const b = [500, 1300, 2300, 3600, 1e9].findIndex((x) => ft < x); (bands[b] ??= {})[h.kind] = (bands[b][h.kind] || 0) + 1; }
        for (const k in f) (first[k] ??= []).push(Math.round(f[k])); }
      L.reset(1.2); L.rand = Math.random; return { first, bands, seeds };
    });
    for (const [k, ft] of Object.entries(MEET)) { const l = (r.first[k] || []).sort((a, b) => a - b); say(`${k} from ${ft}`, l.length === r.seeds && l[0] >= ft - 15 && l[l.length - 1] <= ft + 260, `${l.length} climbs, ${l[0]} to ${l[l.length - 1]}, middle ${l[l.length >> 1]}`); }
    console.log('per climb by stretch', JSON.stringify(Object.fromEntries(Object.entries(r.bands).map(([b, o]) => [b, Object.fromEntries(Object.entries(o).map(([k, n]) => [k, +(n / r.seeds).toFixed(1)]))]))));
    say('meet: no page errors', !errors.length, errors.join()); await browser.close();
  },
  async warm() {
    const { browser, page, errors } = await open('?test', { dpr: 2, seed: 4 }); await testAt(page, 'warm'); await carry(page);
    await page.waitForFunction(() => __game.weather.now === 'warm' && __game.weather.warm.t > 1.35, null, { timeout: 60000, polling: 16 }); await page.screenshot({ path: out + '/warm.png' });
    // still in the column, falling: she is carried up, let go gently, and it pushes nobody who is outside it
    const r = await page.evaluate(() => { clearInterval(window.__up); const g = __game, w = g.weather.warm; window.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyP' })); const s = (x, y) => ({ camY: 0, halfH: 9, x, y, reach: 3.5, held: false }); let on = 0, off = 0, go = 0, puffs = 0, reach = 0; for (let n = 0; n < 40; n++) { const x0 = Math.random() * 6 - 3; w.reset(); let t = 0; while (w.t < 0 && t++ < 2000) w.update(1 / 120, true, s(x0, 0)); puffs++; if (Math.abs(w.x) <= 3.5 && Math.abs(w.x - x0) < 2.4) reach++; const x = w.x; while (w.t >= 0) { w.update(1 / 120, true, s(x, 0)); if (w.lift) on++; if (w.letGo) go++; } w.reset(); while (w.t < 0) w.update(1 / 120, true, s(x0, 0)); const x2 = w.x + 1.3; while (w.t >= 0) { w.update(1 / 120, true, s(x2, 0)); if (w.lift) off++; } } w.reset(); return { on: on / puffs / 120, off, go: go / puffs, reach, puffs }; });
    say('a puff lifts for about a second, only inside, and lets go once', r.on > 0.8 && r.on < 1.7 && r.off === 0 && r.go === 1, JSON.stringify(r)); say('always within an easy lean', r.reach === r.puffs);
    say('warm: no page errors', !errors.length, errors.join()); await browser.close();
  },
  async lift() {   // really played: how far one puff takes her, and that she always comes down on something
    const { browser, page, errors } = await open('?test', { seed: 9 }); await testAt(page, 'warm'); await carry(page); await page.waitForFunction(() => __game.weather.now === 'warm', null, { timeout: 60000 });
    const r = await page.evaluate(() => new Promise((res) => { clearInterval(window.__up); const g = __game; let y0 = null, most = 0; const f = () => { const w = g.weather.warm; if (w.t >= 0 && w.t < 1.9) g.B.x = w.x; if (w.lift && y0 === null) y0 = g.B.y; if (y0 !== null) { most = Math.max(most, g.B.y - y0); if (!w.lift && g.B.vy < 0) return res({ feet: Math.round(most * 6.56) }); } else if (g.B.y < g.camY - 3) g.B.vy = 15; requestAnimationFrame(f); }; f(); }));
    say('one puff is a lift, not a rocket', r.feet > 25 && r.feet < 130, JSON.stringify(r)); say('lift: no page errors', !errors.length, errors.join()); await browser.close();
  },
  async surprises() {
    await Promise.all([['tv', 400, [1.5, 4]], ['sit', 1200, [0.6, 1.1, 2.4]], ['eye', 2100, []], ['lights', 3500, [0.12, 0.5, 2.4, 6]]].map(async ([k, ft, shots]) => {
      const { browser, page, errors } = await open('?test', { dpr: 2, seed: 12 }); await testAt(page, k); await page.waitForTimeout(400);
      say(`${k}: nothing yet just below it`, await page.evaluate(() => !__game.surprise.now && __game.surprise.world === 1 && __game.gaze.phase === 'idle')); await carry(page);
      if (k === 'eye') { await page.waitForFunction(() => __game.gaze.phase !== 'idle', null, { timeout: 60000 }); say('eye opens at its height', await page.evaluate(() => __game.maxY * 6.56168) >= ft - 1); await page.waitForTimeout(1700); await page.screenshot({ path: `${out}/eye.png` }); }
      else {
        await page.waitForFunction((k) => __game.surprise.now === k, k, { timeout: 60000, polling: 16 }); const got = await page.evaluate(() => __game.maxY * 6.56168); say(`${k} starts at its height`, got >= ft - 1 && got < ft + 60, Math.round(got));
        for (const t of shots) { await page.waitForFunction((t) => __game.surprise.t >= t, t, { polling: 16, timeout: 60000 }); await page.screenshot({ path: `${out}/${k}-${t}.png` }); }
        await page.waitForFunction(() => __game.surprise.now === '', null, { timeout: 90000 }); await page.waitForTimeout(3500);
        say(`${k} leaves everything as it was`, await page.evaluate(() => { const s = __game.surprise; return s.world === 1 && s.hero === 1 && s.quake === 0; }));
      }
      await page.evaluate(() => { clearInterval(window.__up); __game.gameOver(); }); await page.waitForTimeout(500); say(`${k}: no page errors`, !errors.length, errors.join()); await browser.close();
    }));
  },
  async flashes() {   // never more than three flashes in a second
    const { browser, page } = await open('?test'); await page.waitForFunction(() => __game.state === 'title');
    const r = await page.evaluate(() => { const s = __game.surprise, res = {}; for (const [k, ft] of [['tv', 400], ['lights', 3500]]) { let worst = 0; for (let n = 0; n < 30; n++) { s.reset(ft - 1); const v = { ft, camY: 0, halfH: 9, halfW: 4, inset: 0, on: true }, lum = []; for (let i = 0; i < 1600; i++) { s.update(1 / 100, v); lum.push(k === 'tv' ? s.bright * s.tvK : s.world); } const turns = []; let far = lum[0], dir = 0; lum.forEach((l, i) => { if (dir && Math.sign(l - far) === dir) far = l; else if (Math.abs(l - far) > 0.1) { dir = Math.sign(l - far); far = l; turns.push(i); } }); for (const a of turns) worst = Math.max(worst, turns.filter((b) => b >= a && b < a + 100).length); } res[k] = worst; s.reset(); } return res; });
    say('at most 6 light changes (3 flashes) in any second', r.tv > 0 && r.tv <= 6 && r.lights > 0 && r.lights <= 6, JSON.stringify(r)); await browser.close();
  },
  async climbs() {
    const { browser, page, errors } = await open(''); await page.waitForFunction(() => __game.state === 'title'); const list = () => page.evaluate(() => JSON.parse(localStorage.getItem('climbs.v1') || '[]').map((c) => [c.ft, c.end]));
    const go = async (ft) => { await page.evaluate(() => __game.play()); await page.waitForFunction(() => __game.state === 'play'); await page.evaluate((ft) => { const g = __game; g.level.reset(ft / 6.56168); g.B.y = ft / 6.56168 + 0.01; g.B.vy = -1; }, ft); await page.waitForTimeout(150); };
    await go(1000); const seen = await page.evaluate(() => { __game.gameOver(); return Math.floor(__game.maxY * 6.56168); }); await page.waitForTimeout(1200);
    await go(2000); await page.keyboard.press('KeyP'); await page.locator('#quit').click(); const l = await list(); say('a fall and a quit are both remembered', l.length === 2 && l[0][0] === seen && l[0][1] === 'fall' && l[1][0] >= 1999 && l[1][1] === 'quit', JSON.stringify([seen, l]));
    say('the save sits under the game\'s own name', await page.evaluate(() => Storage.prototype.getItem.call(localStorage, 'climbs.v1') !== null && Object.keys(localStorage).includes('jumper.climbs.v1')));
    await page.goto('http://localhost:4173/keira.html?test'); await page.waitForFunction(() => window.__game?.state === 'title'); await testAt(page, 'sit'); await page.evaluate(() => __game.gameOver()); await page.waitForTimeout(1500); say('a test climb is not', (await list()).length === 2);
    await page.locator('#home').click(); await page.locator('#setBtn').click(); await page.waitForTimeout(400); say('the test card sums them up', /2 climbs here/.test(await page.locator('#climbsN').innerText()), await page.locator('#climbsN').innerText());
    say('climbs: no page errors', !errors.length, errors.join()); await browser.close();
    for (const [w, h] of [[390, 844], [320, 568], [900, 520]]) { const o = await open('?test', { w, h, dpr: 2 }); await o.page.locator('#setBtn').click(); await o.page.waitForTimeout(400); await o.page.screenshot({ path: `${out}/settings-${w}.png` }); await o.browser.close(); }
  },
};
Promise.all((process.argv[3] ? process.argv[3].split(',') : Object.keys(tests)).map((k) => tests[k]().catch((e) => say(k, false, e.message)))).then(() => process.exit());
