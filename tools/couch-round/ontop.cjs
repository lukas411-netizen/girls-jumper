// she always bounces from ON TOP of a seat: middle, end and near miss, at smooth and at very slow frames. Needs vite preview on 4173. node ontop.cjs
const { open } = require('./lib.cjs'); const say = (n, ok, more = '') => { console.log(ok ? 'ok  ' : 'FAIL', n, more); if (!ok) process.exitCode = 1; };
Promise.all([8, 16, 50, 100].map(async (ms) => {
  // the page's frames are driven by hand, exactly ms apart
  const { browser, page, errors } = await open('', { seed: 11, w: 200, h: 430, init: `let q = []; window.requestAnimationFrame = (f) => { q.push(f); return q.length; }; let now = performance.now(); window.__frame = (ms) => { now += ms; const r = q; q = []; for (const f of r) f(now); }; window.__iv = setInterval(() => { now = Math.max(now, performance.now()); __frame(0); }, 30);` });
  await page.waitForFunction(() => __game.state === 'title'); await page.evaluate(() => __game.play()); await page.waitForFunction(() => __game.state === 'play', null, { timeout: 40000 });
  const r = await page.evaluate((ms) => {
    clearInterval(__iv); __game.renderer.render = () => {}; const g = __game, low = [], none = []; let n = 0; const y0 = g.camY;
    for (const off of [-0.95, -0.3, 0, 0.2, 0.27, 0.3, 0.45, 0.6]) for (const side of [1, -1]) for (const vy of [-1, -6, -14]) for (const start of [0.05, 0.33, 0.71]) {
      for (const p of g.level.platforms) { p.broken = true; } g.level.hazards.length = 0; g.level.bolts.length = 0;
      const p = g.level.add('normal', 0, y0, 1.9), top = p.y + 0.17; p.vx = 0;
      Object.assign(g.B, { x: side * (p.w / 2 + off), y: top + start, vx: 0, vy, hurt: 0, rush: 0, dragDX: 0 });
      let hit = -1; for (let t = 0; t < 900; t += ms) { __frame(ms); if (hit < 0 && g.B.vy > 0) { hit = t; n++; } if (hit >= 0 && g.B.vy > 0) { const d = g.girl.root.position.y - top; if (d < -0.06) low.push([off * side, vy, t, +d.toFixed(2)]); } if (hit >= 0 && t - hit > 350) break; }
      if (hit < 0) none.push([off * side, vy, start]);
    }
    return { n, low: low.length, worst: low.slice(0, 3), none };
  }, ms);
  say(`${ms} ms frames: never drawn below the top`, r.n >= 140 && !r.low, JSON.stringify(r)); say(`${ms} ms: no page errors`, !errors.length, errors.join()); await browser.close();
})).then(() => process.exit(), (e) => { console.log('FAIL', e.message); process.exit(1); });
