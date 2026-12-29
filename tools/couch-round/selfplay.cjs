// the game plays itself from the bottom a few times at once: how high, how long, what hit her. node selfplay.cjs <climbs> <seconds>
const { open } = require('./lib.cjs'); const N = +process.argv[2] || 4, S = +process.argv[3] || 50;
Promise.all(Array.from({ length: N }, async (_, i) => {
  const { browser, page, errors } = await open('?autopilot', { seed: 100 + i, w: 200, h: 430 });
  await page.evaluate(() => { __game.play(1); window.__log = []; let h = false; window.__iv = setInterval(() => { const g = __game; if (g.B.hurt > 0 && !h) __log.push(Math.round(g.maxY * 6.56)); h = g.B.hurt > 0; }, 30); });
  const t = Date.now(); while (Date.now() - t < S * 1000 && await page.evaluate(() => __game.state !== 'over')) await page.waitForTimeout(500);
  console.log(i, JSON.stringify(await page.evaluate(() => ({ state: __game.state, ft: Math.round(__game.maxY * 6.56), knockedAt: __log }))), Math.round((Date.now() - t) / 1000) + 's', errors.join() || 'no errors'); await browser.close();
})).then(() => process.exit());
