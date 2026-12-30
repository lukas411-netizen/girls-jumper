// the girl is picked on the start screen only: no badges, no keys, and AGAIN keeps her. Needs vite preview on 4173.
const { open } = require('./lib.cjs'); const out = process.argv[2] || '/tmp';
const say = (n, ok, more = '') => { console.log(ok ? 'ok  ' : 'FAIL', n, more); if (!ok) process.exitCode = 1; };
const who = (page) => page.evaluate(() => __game.kids.map((k, i) => (k.root.visible ? i : -1)).filter((i) => i >= 0).join());
(async () => {
  const { browser, page, errors } = await open('', { dpr: 2 }); await page.waitForFunction(() => __game.state === 'title');
  for (const [pick, i] of [['#pickMila', '1'], ['#pickKeira', '0']]) {
    await page.locator(pick).dispatchEvent('click'); await page.locator('#play').dispatchEvent('click'); await page.waitForFunction(() => __game.state === 'play', null, { timeout: 30000 });
    for (const k of ['1', '2', '3']) await page.keyboard.press(k);
    await page.waitForTimeout(600); say(pick + ' climbs, and the number keys do nothing', await who(page) === i, await who(page));
    say('no badges', await page.locator('#team button:visible').count() === 0); await page.screenshot({ path: `${out}/play${i}.png` });
    await page.evaluate(() => __game.gameOver()); await page.waitForTimeout(2500); await page.locator('#again').dispatchEvent('click'); await page.waitForFunction(() => __game.state === 'play', null, { timeout: 30000 });
    await page.waitForTimeout(300); say('AGAIN keeps her', await who(page) === i, await who(page)); await page.evaluate(() => __game.gameOver()); await page.waitForTimeout(2500); await page.locator('#home').dispatchEvent('click'); await page.waitForFunction(() => __game.state === 'title');
  }
  await browser.close();
  const g = await open('?companion=george'); await g.page.evaluate(() => __game.play()); await g.page.waitForFunction(() => __game.state === 'play', null, { timeout: 30000 }); await g.page.waitForTimeout(300);
  say("George's button still shows", await g.page.locator('#compBtn').isVisible()); await g.browser.close();
  say('no page errors', !errors.length && !g.errors.length, errors.concat(g.errors).join());
})().catch((e) => { console.log('FAIL', e.message); process.exit(1); });
