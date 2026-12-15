const pw = require('playwright');
(async () => {
  const b = await pw.chromium.launch({ channel: 'chrome' });
  try {
    const p = await b.newPage();
    await p.goto(require('./url.cjs'));
    await p.waitForSelector('.active');
    console.log(
      await p.evaluate(() => {
        const check = (test) => {
          if (!test) throw Error('timing');
        };
        const clock = performance.now();
        performance.now = () => clock;
        let tick;
        window.requestAnimationFrame = (cb) => {
          tick = cb;
          return 0;
        };
        go(1, 1);
        for (const [t, c] of curve.slice(0, -1)) {
          tick(clock + 970 * t);
          check(Math.abs(cover(t) - c) < 0.00001);
          const a = slides[0],
            b = slides[1];
          const actual = parseFloat(a.section.style.clipPath.split(' ')[1]);
          check(Math.abs(actual - c * 100) < 0.001);
          for (const name in depth) {
            const dx = parseFloat(b.layers[name].style.transform.split('(')[1]);
            check(
              Math.abs(
                dx - depth[name] * 100 * (1 - Math.max(0, Math.min(1, (t - 0.5) / 0.42))) ** 2,
              ) < 0.001,
            );
          }
        }
        tick(clock + 969.99);
        check(busy);
        tick(clock + 970.001);
        check(!busy && current === 1);
        return 'timings and layers passed';
      }),
    );
  } finally {
    await b.close();
  }
})();
