// safe landings, the first-visit story and the Finds box. Needs: npx vite preview --port 4173. Pictures go to the folder given.
const { open } = require('./lib.cjs'); const out = process.argv[2] || '/tmp';
const say = (n, ok, more = '') => console.log(ok ? 'ok  ' : 'FAIL', n, more);
const start = async (page) => { await page.evaluate(() => __game.play()); await page.waitForFunction(() => __game.state === 'play', null, { timeout: 30000 }); };
// an empty couch with only the seats given, and her placed above it
const stage = (page, seats, B) => page.evaluate(({ seats, B }) => { const g = __game, L = g.level, y0 = g.camY; L.reset(y0); L.topY = 1e6; const s = seats.map(([x, dy, w, t]) => L.add(t || 'normal', x, y0 + dy, w)); Object.assign(g.B, { hurt: 0, rush: 0, float: 0, x: B.x, y: y0 + B.dy, vx: 0, vy: B.vy }); window.__s = s; window.__n0 = L.platforms.length; return y0; }, { seats, B });
const tests = {
  async edge() {
    const { browser, page, errors } = await open('', { dpr: 2 }); await start(page);
    // the hang itself, frozen mid-save (first, because a miss below ends the climb)
    await stage(page, [[0, 0, 1.6]], { x: 1.3, dy: 0.5, vy: -1 });
    const froze = await page.evaluate(() => new Promise((res) => { const t0 = performance.now(); const f = () => { if (Math.abs(__game.edgeDX) > 0.02) { window.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyP' })); document.getElementById('paused').classList.add('hidden'); return res(true); } if (performance.now() - t0 > 8000) return res(false); requestAnimationFrame(f); }; f(); }));
    await page.waitForTimeout(400); await page.screenshot({ path: out + '/edge.png' }); say('caught the near miss', froze);
    await page.evaluate(() => window.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyP' })));
    await page.waitForFunction(() => Math.abs(__game.edgeDX) < 0.001, null, { timeout: 9000 });   // let that save wear off before timing the next
    for (const [gap, want] of [[0.1, 'land'], [0.45, 'save'], [0.6, 'save'], [0.75, 'miss']]) {
      await stage(page, [[0, 0, 1.6]], { x: 0.8 + gap, dy: 0.6, vy: -1 });
      const r = await page.evaluate(() => new Promise((res) => { const g = __game, t0 = performance.now(), y = __s[0].y; const f = () => { if (g.B.vy > 5) return res(Math.abs(g.edgeDX) > 0.01 ? 'save' : 'land'); if (g.B.y < y - 0.4) return res('miss'); if (performance.now() - t0 > 9000) return res('timeout'); requestAnimationFrame(f); }; f(); }));
      say(`edge ${gap}`, r === want, r);
      await page.waitForTimeout(900);
    }
    say('no page errors', !errors.length, errors.join()); await browser.close();
  },
  async carried() {
    const { browser, page, errors } = await open('', {}); await start(page);
    const falls = async (n) => page.evaluate((n) => new Promise((res) => { const g = __game; let l = 0, was = g.B.vy; const t0 = performance.now(); const f = () => { if (g.state !== 'play') return res('fell'); if (g.B.vy > 8 && was < 0) l++; was = g.B.vy; if (l >= n) return res('landed'); if (performance.now() - t0 > 20000) return res('timeout'); requestAnimationFrame(f); }; f(); }), n);
    await stage(page, [], { x: 0.5, dy: 0, vy: 5 }); await page.evaluate(() => { __game.B.rush = 0.05; });
    let r = await falls(1); say('let go over nothing: a seat is there', r === 'landed', r + ' seats ' + await page.evaluate(() => __game.level.platforms.length)); await page.waitForTimeout(500); await page.screenshot({ path: out + '/puffed.png' });
    await stage(page, [[0.5, 0.5, 1.8]], { x: 0.5, dy: 0, vy: 5 }); await page.evaluate(() => { __game.B.rush = 0.05; }); await page.waitForTimeout(400);
    // the way on is only for an empty couch: one seat is in reach here, so no spare seat appears under her
    say('let go near a seat: no extra', await page.evaluate(() => __game.level.platforms.length) === 1);
    await stage(page, [[0, -1, 1.8]], { x: 0, dy: 0.5, vy: -1 }); r = await falls(1); const one = await page.evaluate(() => __game.level.platforms.length); r = await falls(1); await page.waitForTimeout(100);
    const two = await page.evaluate(() => { const L = __game.level.platforms.map((p) => p.y).sort((a, b) => a - b); return { n: L.length, step: Math.max(...L.slice(1).map((y, i) => y - L[i])) }; });
    say('stranded: help on the second bounce, not the first', one === 1 && two.n > 1 && two.step < 3.3, JSON.stringify({ one, two }));
    await stage(page, [], { x: 0.5, dy: 0, vy: 5 }); await page.evaluate(() => __game.startDive()); await page.evaluate(() => { __game.level.reset(__game.camY); __game.level.topY = 1e6; }); await page.waitForFunction(() => __game.state === 'play', null, { timeout: 40000 });
    r = await falls(1); say('warm breath lets go over nothing: a seat is there', r === 'landed', r);
    say('no page errors', !errors.length, errors.join()); await browser.close();
  },
  async finds() {
    const { browser, page, errors } = await open('', { story: true, dpr: 2 });
    await page.waitForFunction(() => __game.state === 'intro', null, { timeout: 9000 }); say('first visit plays the story', true); await page.waitForTimeout(5000); await page.screenshot({ path: out + '/story.png' });
    await page.locator('#kmIntro .skip').dispatchEvent('pointerdown'); await page.waitForFunction(() => __game.state === 'title', null, { timeout: 9000 });
    await start(page);
    // three finds, one of them one of a kind, picked up in play
    for (const id of ['cheese', 'cheese', 'die']) { await page.evaluate((id) => { const g = __game, L = g.level, y = g.B.y; let f; for (let i = 0; i < 400 && !f; i++) { L.fill(L.topY + 20); f = L.finds.find((q) => q.alive && q.def.id === id); } if (!f) throw new Error('no ' + id); f.x = g.B.x; f.y = g.B.y + 0.7; }, id); await page.waitForTimeout(500); }
    say('one-of-a-kind will not come again', await page.evaluate(() => __game.level.have.has('die')));
    await page.evaluate(() => __game.gameOver()); await page.waitForTimeout(5500); await page.screenshot({ path: out + '/ticket.png' });
    const t = await page.locator('#overRows').innerText(); say('ticket', !/house/i.test(t) && /Finds box/.test(t), JSON.stringify(t));
    await page.reload(); await page.waitForFunction(() => !!window.__game, null, { timeout: 60000 }); await page.waitForTimeout(1500);
    say('second visit goes straight in', await page.evaluate(() => __game.state) === 'title'); await page.screenshot({ path: out + '/title.png' });
    say('count kept', /2\s*\/\s*13/.test(await page.locator('#findsBtn').textContent()), await page.locator('#findsBtn').textContent());
    await page.locator('#setBtn').click(); await page.locator('#findsBtn').click(); await page.waitForTimeout(800); await page.screenshot({ path: out + '/finds.png' });
    await page.locator('#bookBack').click(); await page.locator('#setBtn').click(); await page.locator('#bookBtn').click(); await page.waitForTimeout(500); say('Book still opens', await page.locator('#bookTitle').innerText() === 'Book of Weird Things');
    say('house save never made', await page.evaluate(() => !Object.keys(localStorage).some((k) => /kmhouse/.test(k))), await page.evaluate(() => Object.keys(localStorage).join(' ')));
    say('no page errors', !errors.length, errors.join()); await browser.close();
  },
};
Promise.all((process.argv[3] ? [process.argv[3]] : Object.keys(tests)).map((k) => tests[k]().catch((e) => { console.log('FAIL', k, e.message); process.exitCode = 1; }))).then(() => process.exit());
