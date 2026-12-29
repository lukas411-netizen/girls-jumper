// all the weather, test climbs, feet and the controls card. Needs vite preview on 4173. Pictures go to the folder given.
const { open } = require('./lib.cjs'); const out = process.argv[2] || '/tmp';
const say = (n, ok, more = '') => { console.log(ok ? 'ok  ' : 'FAIL', n, more); if (!ok) process.exitCode = 1; };
const start = async (page) => { await page.evaluate(() => __game.play()); await page.waitForFunction(() => __game.state === 'play', null, { timeout: 30000 }); };
// put her at a height in feet, above a real stretch of couch, on a wide seat so she stays there
const at = (page, ft) => page.evaluate((ft) => { const g = __game, y = ft / 3.28084 / 2; g.level.reset(y); const p = g.level.add('normal', 0, y - 2, 30); p.vx = 0; Object.assign(g.B, { x: 0, y: y - 1, vx: 0, vy: 3, hurt: 0, rush: 0 }); g.B.y = y; clearInterval(window.__up); window.__up = setInterval(() => { if (g.state === 'play' && g.B.y < g.camY - 3) g.B.vy = 15; }, 50); }, ft);   // and never let her fall while a picture is waited for
const tests = {
  async card() {
    const { browser, page, errors } = await open('', { dpr: 2 }); await start(page);
    say('controls card shows at the start', await page.locator('#hint').isVisible()); await page.screenshot({ path: out + '/card.png' });
    await page.evaluate(() => { const g = __game; g.level.add('normal', g.B.x, g.B.y - 1, 6); g.B.vy = -1; });
    await page.waitForFunction(() => __game.B.vy > 8, null, { timeout: 9000 }); await page.waitForTimeout(200);
    say('and goes on the first landing', !(await page.locator('#hint').isVisible())); say('card: no page errors', !errors.length, errors.join()); await browser.close();
  },
  async feet() {
    const { browser, page, errors } = await open('', { init: `if(!localStorage.getItem('jumper.keiramila.save.v1'))Storage.prototype.setItem.call(localStorage,'jumper.keiramila.save.v1','{"bolts":3,"best":700,"owned":["emerald"],"skin":"emerald","muted":false}')` });
    await page.waitForFunction(() => __game.state === 'title'); await page.waitForTimeout(1000);
    const t = await page.locator('#climb').innerText(); say('an old best in metres reads in feet', /2,297 ft/.test(t), JSON.stringify(t)); await page.screenshot({ path: out + '/title.png' });
    await start(page); await at(page, 2450); await page.waitForTimeout(600); const hud = await page.evaluate(() => new Promise((res) => requestAnimationFrame(() => { __game.gameOver(); res(String(Math.floor(__game.maxY * 2 * 3.28084)).replace(/(\d)(\d{3})$/, '$1,$2')); }))); await page.waitForTimeout(4500); await page.screenshot({ path: out + '/ticket.png' });
    const over = await page.locator('#overScore').innerText(), saved = await page.evaluate(() => JSON.parse(localStorage.getItem('keiramila.save.v1'))), n = +over.replace(/\D/g, '');
    say('ticket, tape and save agree', over.startsWith(hud) && saved.bestFt === n && saved.best === Math.floor(n / 3.28084), JSON.stringify({ hud, over, saved }));
    await page.reload(); await page.waitForFunction(() => window.__game?.state === 'title', null, { timeout: 60000 }); say('the best is exact after a reload', (await page.locator('#climb').innerText()).includes(over));
    say('feet: no page errors', !errors.length, errors.join()); await browser.close();
  },
  async sky() {
    const { browser, page, errors } = await open('', { seed: 5 }); await start(page); await page.evaluate(() => window.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyP' })));   // paused, so only the test moves the weather
    // the real weather run by hand for a minute at each height
    const r = await page.evaluate(() => {
      const w = __game.weather, res = {}, sky = (ft, o = {}) => ({ m: ft / 3.28084, camY: 0, halfH: 8, halfW: 4, on: true, held: false, x: 0, reach: 3.5, inset: 0, seats: [], ...o });
      for (const ft of [400, 1250, 1400, 1950, 2400, 3300, 3700, 4700, 5100, 6100, 6500]) { w.reset(); let gusts = 0, most = 0, run = 0, was = 0, rain = 0, snow = 0, bolts = 0, bw = 0; for (let i = 0; i < 3600; i++) { const p = w.update(1 / 60, sky(ft)); run += p; if (w.env > 0 && !was) { gusts++; run = p; } was = w.env > 0; if (bw > 0 && w.storm.warn === 0) bolts++; bw = w.storm.warn; most = Math.max(most, Math.abs(run)); rain = Math.max(rain, w.rain); snow = Math.max(snow, w.snow); } res[ft] = { now: w.now, gusts, most: +most.toFixed(1), rain, snow, bolts }; }
      // carried straight from the rain into the snow: still a rest between them
      w.reset(); for (let i = 0; i < 300; i++) w.update(1 / 60, sky(3100)); let rest = 0; while (w.now !== 'snow' && rest < 1200) { w.update(1 / 60, sky(3700)); rest++; }
      w.reset(); let held = 0; for (let i = 0; i < 3600; i++) held += Math.abs(w.update(1 / 60, sky(2500, { held: true }))); w.reset();
      return { res, rest: rest / 60, held };
    });
    const k = r.res; console.log(JSON.stringify(r));
    say('each height has its weather', ['calm', 'calm', 'wind', 'calm', 'rain', 'calm', 'snow', 'calm', 'storm', 'calm', 'wind'].every((n, i) => Object.values(k)[i].now === n));
    say('calm is calm', [400, 1250, 1950, 3300, 4700, 6100].every((f) => !k[f].gusts && !k[f].rain && !k[f].snow && !k[f].bolts));
    say('gusts are stronger in the rain, none in the snow', k[2400].most > k[1400].most && !k[3700].gusts); say('lightning only in the storm', k[5100].bolts > 4 && !k[2400].bolts);
    say('at least 8 seconds of calm between two kinds', r.rest >= 7.9 && r.rest < 9, r.rest.toFixed(1)); say('held: no push', r.held === 0);
    say('sky: no page errors', !errors.length, errors.join()); await browser.close();
  },
  async snow() {
    const { browser, page, errors } = await open('?test', { seed: 6 }); await page.locator('#setBtn').click(); await page.locator('#testRow [data-k=snow]').click(); await page.waitForFunction(() => __game.state === 'play');
    // how far she slides after letting go of the arrow key, off a bare seat and off a snowy one
    const glide = (deep) => page.evaluate((deep) => new Promise((res) => { const g = __game, y = g.camY - 2; g.level.reset(y); g.level.topY = 1e6; g.level.hazards.length = 0; const p = g.level.add('normal', 0, y, 40); g.weather.seats.tread = () => deep; Object.assign(g.B, { x: -2, y: y + 0.6, vx: 0, vy: -2, hurt: 0 }); let x0 = null, ph = 0; const key = (t) => window.dispatchEvent(new KeyboardEvent(t, { code: 'ArrowRight', key: 'ArrowRight' })); const f = () => { if (!ph && g.B.vy > 8) { ph = 1; key('keydown'); setTimeout(() => { key('keyup'); x0 = g.B.x; ph = 2; }, 300); } if (ph === 2 && (Math.abs(g.B.vx) < 0.4 || g.B.vy < -13)) return res(+(g.B.x - x0).toFixed(2)); requestAnimationFrame(f); }; f(); }), deep);
    const bare = await glide(0), deep = await glide(1); say('snow is slippery, but she can still stop', deep > bare * 1.6 && deep < 3.2, JSON.stringify({ bare, deep }));
    say('snow: no page errors', !errors.length, errors.join()); await browser.close();
  },
  async testclimb() {
    const { browser, page, errors } = await open('?test', { init: `if(!localStorage.getItem('jumper.purse.v1')){const s=Storage.prototype.setItem;s.call(localStorage,'jumper.purse.v1','{"coins":7,"button":2,"thread":1}');s.call(localStorage,'jumper.keiramila.save.v1','{"bolts":0,"best":300,"owned":["emerald"],"skin":"emerald","muted":false}')}` });
    const kept = () => page.evaluate(() => JSON.stringify(['purse.v1', 'keiramila.save.v1', 'ung_book', 'ung_runs', 'couch.lastRun.v1'].map((k) => localStorage.getItem(k)))), was = await kept();
    await page.locator('#setBtn').click(); await page.locator('#testRow [data-k=storm]').click(); await page.waitForFunction(() => __game.state === 'play');
    await page.evaluate(() => { const g = __game; for (let i = 0; i < 5; i++) { const b = g.hz.makePenny(g.B.x, g.B.y + 0.6, 25); g.level.bolts.push(b); g.level.scene.add(b.m); } g.book.see('crayon'); }); await page.waitForTimeout(1500);
    say('it starts up there', await page.evaluate(() => __game.maxY * 6.56 > 4900)); say('coins count on the screen', (await page.evaluate(() => __game.purse.have().coins)) >= 132);
    // a bolt right on her, then one well to the side
    const hit = await page.evaluate(() => { const g = __game, w = g.weather; Object.assign(g.B, { hurt: 0, rush: 0, vy: 8 }); w.strike(g.B.x + 3, 0.62); const miss = g.B.hurt; w.strike(g.B.x, 0.62); return { miss, hit: g.B.hurt, vy: g.B.vy, state: g.state }; }); say('lightning knocks her back and does not end the climb', hit.miss === 0 && hit.hit > 1 && hit.vy < 0 && hit.state === 'play', JSON.stringify(hit));
    await page.evaluate(() => __game.gameOver()); await page.waitForTimeout(2500); say('nothing is saved', (await kept()) === was, await kept());
    await page.locator('#again').click(); await page.waitForFunction(() => __game.state === 'play'); say('AGAIN tests the same spot', await page.evaluate(() => __game.maxY * 6.56 > 4900));
    await page.evaluate(() => __game.gameOver()); await page.waitForTimeout(2500); await page.locator('#home').click(); await page.waitForTimeout(300); say('home shows the real totals and best', (await page.locator('#purse').innerText()).replace(/\s+/g, ' ').trim() === '7 2 1' && /984 ft/.test(await page.locator('#climb').innerText()));
    await page.evaluate(() => __game.play(0)); await page.waitForFunction(() => __game.state === 'play'); say('the next real climb starts at the bottom', await page.evaluate(() => __game.maxY < 20)); await page.evaluate(() => { const g = __game, b = g.hz.makePenny(g.B.x, g.B.y + 0.6, 1); g.level.bolts.push(b); g.level.scene.add(b.m); }); await page.waitForTimeout(900);
    say('and keeps what it picks up', await page.evaluate(() => JSON.parse(localStorage.getItem('purse.v1')).coins) >= 8); say('testclimb: no page errors', !errors.length, errors.join()); await browser.close();
    const n = await open(''); say('no test starts without ?test', await n.page.locator('#testRow').count() === 0); await n.browser.close();
  },
  async pictures() {
    await Promise.all([[390, 844], [900, 520], [320, 568]].map(async ([w, h]) => {
      const { browser, page, errors } = await open('', { w, h, dpr: w === 390 ? 2 : 1, seed: 3 }); await start(page);
      for (const [ft, name] of [[1450, 'wind'], [2500, 'rain']]) {
        await at(page, ft); await page.waitForFunction((r) => __game.weather.env > 0.9 && (!r || __game.weather.rain > 0.95), name === 'rain', { timeout: 60000, polling: 30 }); await page.screenshot({ path: `${out}/${name}-${w}.png` });
      }
      await page.evaluate(() => __game.gameOver()); await page.waitForTimeout(1500); await start(page); await at(page, 850); await page.waitForTimeout(500); await page.screenshot({ path: `${out}/tape-${w}.png` });
      const gap = await page.evaluate(() => { const a = document.getElementById('height').getBoundingClientRect(), b = document.getElementById('nextUp').getBoundingClientRect(); return b.width ? b.left - a.right : 99; }); say(`${w}: tape label clear of the height`, gap >= 0, gap.toFixed(0));
      await page.evaluate(() => __game.gameOver()); await page.waitForTimeout(2500); say(`${w}: weather stops with the climb`, await page.evaluate(() => __game.weather.rain === 0 && __game.weather.env === 0 && __game.weather.now === 'calm'));
      say(`${w}: no page errors`, !errors.length, errors.join()); await browser.close();
    }));
  },
};
Promise.all((process.argv[3] ? [process.argv[3]] : Object.keys(tests)).map((k) => tests[k]().catch((e) => say(k, false, e.message)))).then(() => process.exit());
