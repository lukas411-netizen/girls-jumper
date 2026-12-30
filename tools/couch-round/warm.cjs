// Was anything missed by the warm-up (main.ts warm)? Plays itself from several heights and lists every shader still built, and every picture still
// sent to the graphics chip, after the loading screen. Shaders must be none. node warm.cjs <seconds>
const { open } = require('./lib.cjs'); const S = +process.argv[2] || 35;
const RUNS = [[0, 0, ''], [1, 1100, ''], [0, 2200, '&companion=owl'], [1, 3400, '&companion=george'], [0, 4600, ''], [1, 5900, ''], [0, 12000, '']];
Promise.all(RUNS.map(async ([girl, ft, q], i) => {
  const { browser, page, errors } = await open('?autopilot&test' + q, { seed: 40 + i, w: 160, h: 346, init: () => {
    const P = WebGL2RenderingContext.prototype, lp = P.linkProgram; window.__links = 0; P.linkProgram = function (p) { window.__links++; return lp.call(this, p); };
  } });
  const r = await page.evaluate(async ([girl, ft, S]) => {
    const g = __game, I = g.renderer.info, known = new Set(I.programs), out = new Set(), loaded = __links, tex0 = I.memory.textures; let top = 0, most = 0;
    const path = (o) => { const a = []; while (o && a.length < 5) { a.push(o.name || o.type); o = o.parent; } return a.join('<'); };
    g.play(girl, false, ft); const t0 = performance.now();
    while (performance.now() - t0 < S * 1000) {
      await new Promise((r) => setTimeout(r, 30)); top = Math.max(top, g.maxY * 6.56); most = Math.max(most, I.memory.geometries);
      for (const p of I.programs) if (!known.has(p)) { known.add(p); let who = '?'; g.scene.traverse((o) => { if (o.material && g.renderer.properties.get(o.material).currentProgram === p) who = path(o) + ' ' + o.material.type; }); out.add(Math.round(g.maxY * 6.56) + ' ft: ' + who); }
      if (g.state === 'over') g.play(girl, false, ft);
    }
    return { loaded, late: __links - loaded, latePictures: I.memory.textures - tex0, shapes: I.memory.geometries, mostShapes: most, reached: Math.round(top), who: [...out] };
  }, [girl, ft, S]);
  console.log(ft, 'ft', JSON.stringify(r), errors.join() || 'no errors'); await browser.close();
})).then(() => process.exit());
