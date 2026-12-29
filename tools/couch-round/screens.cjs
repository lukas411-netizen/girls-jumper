// the end ticket and the start page on short and tall screens: AGAIN is always on the screen and works. Needs vite preview on 4173.
const { open } = require('./lib.cjs'); const out = process.argv[2] || '/tmp';
const say = (n, ok, more = '') => { console.log(ok ? 'ok  ' : 'FAIL', n, more); if (!ok) process.exitCode = 1; };
const one = async (w, h) => {
  const at = `${w}x${h}`, { browser, page, errors } = await open('', { w, h, dpr: 1 });
  const inside = (sel) => page.evaluate((s) => { const r = document.querySelector(s).getBoundingClientRect(); return r.width > 0 && r.top >= 0 && r.left >= 0 && r.bottom <= innerHeight && r.right <= innerWidth; }, sel);
  await page.waitForFunction(() => __game.state === 'title'); await page.waitForTimeout(1500); await page.screenshot({ path: `${out}/title-${at}.png` });
  say(at + ' purse and settings on the screen', await inside('#purse') && await inside('#setBtn'));
  await page.locator('#setBtn').click(); await page.waitForTimeout(300); await page.screenshot({ path: `${out}/settings-${at}.png` });
  await page.keyboard.press('Space'); say(at + ' space does not start a climb behind the card', await page.evaluate(() => __game.state) === 'title');
  await page.locator('#soundBtn').click(); say(at + ' sound switches off', await page.evaluate(() => document.getElementById('soundBtn').classList.contains('off'))); await page.locator('#soundBtn').click();
  await page.locator('#findsBtn').click(); say(at + ' Finds opens', await page.locator('#bookTitle').innerText() === 'Finds'); await page.locator('#bookBack').click();
  await page.locator('#setBtn').click(); await page.locator('#setBack').click(); say(at + ' Back closes it', !(await page.locator('#settings').isVisible()));
  await page.evaluate(() => __game.play()); await page.waitForFunction(() => __game.state === 'play', null, { timeout: 30000 });
  // the longest ticket there is: everything found, new pages, a combo
  await page.evaluate(() => { const g = __game; for (const [k, n] of [['p', 40], ['button', 3], ['thread', 2]]) for (let i = 0; i < n; i++) { const b = k === 'p' ? g.hz.makePenny(g.B.x, g.B.y + 0.6, 25) : g.hz.makeGood(k, g.B.x, g.B.y + 0.6); g.level.bolts.push(b); g.level.scene.add(b.m); } for (const id of ['crayon', 'moth', 'peeper']) g.book.see(id); });
  await page.waitForTimeout(1500); await page.evaluate(() => __game.gameOver()); await page.waitForTimeout(4200); await page.screenshot({ path: `${out}/end-${at}.png` });
  say(at + ' AGAIN and home on the screen', await inside('#again') && await inside('#home'));
  const sc = await page.evaluate(() => { const r = document.getElementById('recap'); return { over: r.scrollHeight - r.clientHeight }; });
  if (sc.over > 4) { const b = await page.locator('#recap').boundingBox(); await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2); await page.mouse.wheel(0, 600); await page.waitForTimeout(300); say(at + ' the ticket scrolls', await page.evaluate(() => document.getElementById('recap').scrollTop) > 0, 'hidden px ' + sc.over); }
  await page.locator('#again').click(); await page.waitForFunction(() => __game.state === 'play', null, { timeout: 30000 }); say(at + ' AGAIN starts a climb', true);
  say(at + ' no page errors', !errors.length, errors.join()); await browser.close();
};
const sizes = process.argv[3] ? [process.argv[3].split('x').map(Number)] : [[390, 844], [320, 568], [900, 520], [700, 420]];
Promise.all(sizes.map(([w, h]) => one(w, h).catch((e) => say(`${w}x${h}`, false, e.message)))).then(() => process.exit());
