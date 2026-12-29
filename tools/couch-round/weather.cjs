// wind, rain, feet and the controls card. Needs vite preview on 4173. Pictures go to the folder given.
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
    const { browser, page, errors } = await open('', { seed: 5 }); await start(page);
    // run the real weather by hand for a minute at each height: how often it blows, and how far one gust carries her if she does nothing
    const r = await page.evaluate(() => { const w = __game.weather, res = {}; for (const ft of [400, 1250, 1400, 2200, 2400, 3500, 3700]) { w.reset(); let gusts = 0, most = 0, run = 0, was = 0, rain = 0; for (let i = 0; i < 60 * 60; i++) { const p = w.update(1 / 60, { m: ft / 3.28084, camY: 0, halfH: 8, halfW: 4, on: true, held: false }); run += p; if (w.env > 0 && !was) { gusts++; run = p; } was = w.env > 0; most = Math.max(most, Math.abs(run)); rain = Math.max(rain, w.rain); } res[ft] = { gusts, most: +most.toFixed(1), rain }; } w.reset(); return res; });
    console.log(JSON.stringify(r));
    say('calm below 1,300 ft', !r[400].gusts && !r[1250].gusts); say('light wind, no rain, from 1,300', r[1400].gusts > 5 && !r[1400].rain && r[2200].gusts > 5);
    say('rain and stronger gusts from 2,300 to 3,600', r[2400].rain === 1 && r[3500].rain === 1 && r[2400].most > r[1400].most); say('wind but no rain past 3,600', r[3700].gusts > 5 && !r[3700].rain);
    say('held: no push', await page.evaluate(() => { const w = __game.weather; w.reset(); let t = 0; for (let i = 0; i < 3600; i++) t += Math.abs(w.update(1 / 60, { m: 900, camY: 0, halfH: 8, halfW: 4, on: true, held: true })); w.reset(); return t === 0; }));
    say('sky: no page errors', !errors.length, errors.join()); await browser.close();
  },
  async pictures() {
    await Promise.all([[390, 844], [900, 520], [320, 568]].map(async ([w, h]) => {
      const { browser, page, errors } = await open('', { w, h, dpr: w === 390 ? 2 : 1, seed: 3 }); await start(page);
      for (const [ft, name] of [[1450, 'wind'], [2500, 'rain']]) {
        await at(page, ft); await page.waitForFunction((r) => __game.weather.env > 0.9 && (!r || __game.weather.rain > 0.95), name === 'rain', { timeout: 60000, polling: 30 }); await page.screenshot({ path: `${out}/${name}-${w}.png` });
      }
      await page.evaluate(() => __game.gameOver()); await page.waitForTimeout(1500); await start(page); await at(page, 850); await page.waitForTimeout(500); await page.screenshot({ path: `${out}/tape-${w}.png` });
      const gap = await page.evaluate(() => { const a = document.getElementById('height').getBoundingClientRect(), b = document.getElementById('nextUp').getBoundingClientRect(); return b.width ? b.left - a.right : 99; }); say(`${w}: tape label clear of the height`, gap >= 0, gap.toFixed(0));
      await page.evaluate(() => __game.gameOver()); await page.waitForTimeout(2500); say(`${w}: weather stops with the climb`, await page.evaluate(() => __game.weather.rain === 0 && __game.weather.env === 0));
      say(`${w}: no page errors`, !errors.length, errors.join()); await browser.close();
    }));
  },
};
Promise.all((process.argv[3] ? [process.argv[3]] : Object.keys(tests)).map((k) => tests[k]().catch((e) => say(k, false, e.message)))).then(() => process.exit());
