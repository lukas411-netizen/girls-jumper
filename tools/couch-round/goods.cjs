// coins, buttons and thread: picked up, flown to their counters, kept between visits. Plus Brick Man's picture. Needs vite preview on 4173.
const { open } = require('./lib.cjs'); const out = process.argv[2] || '/tmp';
const say = (n, ok, more = '') => { console.log(ok ? 'ok  ' : 'FAIL', n, more); if (!ok) process.exitCode = 1; };
const HOUSE = '{"coins":7,"mine":"leave me"}';
(async () => {
  const { browser, page, errors } = await open('', { dpr: 2, init: `Storage.prototype.setItem.call(localStorage,'kmhouse.v1','${HOUSE}')`.replace(/"/g, '\\"').replace(/\\"/g, '"') });
  await page.waitForFunction(() => __game.state === 'title'); await page.waitForTimeout(1800); await page.screenshot({ path: out + '/title.png' });
  await page.evaluate(() => __game.play()); await page.waitForFunction(() => __game.state === 'play', null, { timeout: 30000 });
  // a wide seat to bounce on, a brick man on another, and one of each thing beside her
  await page.evaluate(() => { const g = __game, L = g.level, y = g.camY - 2; L.reset(y); L.topY = 1e6; window.__y = y; L.add('normal', 0, y, 30).vx = 0; g.B.x = -1; g.B.y = y + 1; g.B.vy = 5;
    const s = L.add('normal', 1.1, y + 3.2, 1.7), h = g.hz.makeBrickMan(s); L.hazards.push(h); L.scene.add(h.m);
    const put = (b) => { L.bolts.push(b); L.scene.add(b.m); }; put(g.hz.makeGood('button', 0.6, y + 6)); put(g.hz.makeGood('thread', 1.7, y + 6)); put(g.hz.makePenny(-0.4, y + 6, 1)); put(g.hz.makePenny(-1.5, y + 6, 25)); });
  await page.waitForTimeout(700); await page.screenshot({ path: out + '/scene.png' });
  const read = () => page.evaluate(() => ({ run: __game.runBolts, goods: __game.runGoods, chips: ['chipCoins', 'chipButton', 'chipThread'].map((i) => +document.getElementById(i).lastElementChild.textContent), saved: JSON.parse(localStorage.getItem('purse.v1')) }));
  const grab = (k, v) => page.evaluate(([k, v]) => { const g = __game, b = k === 'coin' ? g.hz.makePenny(g.B.x, g.B.y + 0.6, v) : g.hz.makeGood(k, g.B.x, g.B.y + 0.6); g.level.bolts.push(b); g.level.scene.add(b.m); }, [k, v]);
  for (const [k, v, i, n] of [['button', 0, 1, 1], ['thread', 0, 2, 1], ['coin', 1, 0, 1], ['coin', 25, 0, 26]]) {
    await grab(k, v);
    await page.waitForFunction(() => document.querySelector('.pk-fly'), null, { timeout: 5000 }); const mid = await read();
    // a still of it on its way: a copy held where it is a third of the way through, because taking a picture is slower than the flight
    await page.evaluate((k) => { const el = document.querySelector('.pk-fly'), a = el?.getAnimations()[0]; if (!a) return; const was = a.currentTime; a.currentTime = k === 'coin' ? 330 : 200; const c = el.cloneNode(); c.className = 'pk-fly-still'; c.style.cssText += `;position:absolute;width:32px;height:32px;background-size:100% 100%;transform:${getComputedStyle(el).transform}`; a.currentTime = was; el.parentElement.append(c); }, k);
    await page.screenshot({ path: `${out}/fly-${k}${v || ''}.png` }); await page.evaluate(() => document.querySelectorAll('.pk-fly-still').forEach((x) => x.remove()));
    await page.waitForFunction(() => !document.querySelector('.pk-fly'), null, { timeout: 8000 }); await page.waitForTimeout(150); const end = await read();
    say(`${k} ${v || ''} waits, then counts`, mid.chips[i] < n && end.chips[i] === n, `${mid.chips} then ${end.chips}`);
    say('  and is saved', end.saved[['coins', 'button', 'thread'][i]] === n);
  }
  // a big handful at once must still add up
  await page.evaluate(() => { const g = __game; for (let i = 0; i < 30; i++) { const b = g.hz.makePenny(g.B.x, g.B.y + 0.6, 1); g.level.bolts.push(b); g.level.scene.add(b.m); } });
  await page.waitForTimeout(2500); let e = await read(); say('30 coins at once all arrive', e.chips[0] === 56 && e.saved.coins === 56, String(e.chips));
  await page.evaluate(() => __game.gameOver()); await page.waitForTimeout(4500); await page.screenshot({ path: out + '/ticket.png' });
  const pic = await page.evaluate(() => __game.book.pic('brick')); require('fs').writeFileSync(out + '/brick-book.png', Buffer.from(pic.split(',')[1], 'base64'));
  await page.reload(); await page.waitForFunction(() => window.__game?.state === 'title', null, { timeout: 60000 });
  say('still there after a reload', (await page.locator('#purse').innerText()).replace(/\s+/g, ' ').trim() === '56 1 1', await page.locator('#purse').innerText());
  say('house save untouched', await page.evaluate(() => Object.getOwnPropertyDescriptor(window, 'x') === undefined && localStorage['kmhouse.v1']) === HOUSE);
  // how often they turn up
  const c = await page.evaluate(() => { const L = __game.level, n = { button: 0, thread: 0 }, first = { button: [], thread: [] }; for (let s = 0; s < 40; s++) { L.reset(1.2); L.fill(250); for (const k of ['button', 'thread']) { const a = L.bolts.filter((b) => b.good === k); n[k] += a.length; first[k].push(Math.round(Math.min(...a.map((b) => b.y)) * 2)); } } return { per500m: { button: n.button / 40, thread: n.thread / 40 }, firstAt: { button: [Math.min(...first.button), Math.max(...first.button)], thread: [Math.min(...first.thread), Math.max(...first.thread)] } }; });
  say('buttons and thread turn up', c.per500m.button > 8 && c.per500m.thread > 4, JSON.stringify(c));
  say('no page errors', !errors.length, errors.join()); await browser.close();
  // the three counters on a small phone, with big numbers
  const s = await open('', { w: 320, h: 568, dpr: 2, init: `Storage.prototype.setItem.call(localStorage,'jumper.purse.v1','{"coins":12345,"button":128,"thread":64}')` });
  await s.page.waitForFunction(() => __game.state === 'title'); await s.page.waitForTimeout(1500); await s.page.screenshot({ path: out + '/small-title.png' });
  await s.page.evaluate(() => __game.play()); await s.page.waitForFunction(() => __game.state === 'play', null, { timeout: 30000 }); await s.page.waitForTimeout(400); await s.page.screenshot({ path: out + '/small-play.png' });
  const fit = await s.page.evaluate(() => { const r = [...document.querySelectorAll('#pauseBtn,#chips .chip')].map((x) => x.getBoundingClientRect()); return r[3].right <= innerWidth && r.every((x, i) => !i || x.left >= r[i - 1].right - 1); });
  say('counters fit a 320 px phone', fit); await s.browser.close();
})().catch((e) => { console.log('FAIL', e.message); process.exit(1); });
