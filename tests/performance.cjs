const pw = require('playwright');

async function measure(kind) {
  const browser = await pw[kind].launch(kind === 'chromium' ? { channel: 'chrome' } : {});
  try {
    const page = await browser.newPage({
      viewport: { width: 1440, height: 900 },
      deviceScaleFactor: 2,
      reducedMotion: 'no-preference',
    });
    await page.goto(require('./url.cjs'));
    await page.waitForSelector('.slide.active');
    await page.locator('.logo').click();
    await page.evaluate(() => Promise.all(slides.map(s => s.ready)));
    await page.waitForTimeout(1700);
    const results = await page.evaluate(async () => {
      const rows = [];
      for (let i = 0; i < 4; i++) {
        const from = current;
        const frames = [];
        const start = performance.now();
        document.querySelector('.next').click();
        await new Promise(resolve => {
          function tick(time) {
            frames.push(time);
            if (busy) requestAnimationFrame(tick);
            else resolve();
          }
          requestAnimationFrame(tick);
        });
        if (frames.length < 2 || current === from) throw Error('Переход не состоялся');
        const intervals = frames.slice(1).map((t, j) => t - frames[j]);
        rows.push({
          'Вкус': tabs[current].textContent,
          'Время, мс': Math.round(performance.now() - start),
          'Частота rAF, Гц': (1000 * intervals.length / (frames.at(-1) - frames[0])).toFixed(1),
          'Макс. интервал, мс': Math.round(Math.max(...intervals)),
        });
        await new Promise(resolve => setTimeout(resolve, 230));
      }
      return rows;
    });
    console.table(results);
  } finally {
    await browser.close();
  }
}
measure(process.argv[2] || 'chromium').catch(error => {
  console.error(error);
  process.exitCode = 1;
});
