const pw = require('playwright');
const assert = require('node:assert/strict');
const url = require('./url.cjs');

async function verify(kind) {
  const browser = await pw[kind].launch(kind === 'chromium' ? { channel: 'chrome' } : {});
  try {
    const scenarios = url.startsWith('file:') ? ['offline', 'blocked'] : ['online', 'blocked'];
    for (const mode of scenarios) {
      const page = await browser.newPage({ reducedMotion: 'reduce' });
      const errors = [];
      page.on('pageerror', (err) => errors.push(err.message));
      if (mode === 'offline') await page.context().setOffline(true);
      if (mode === 'blocked')
        await page.route('https://images.higgs.ai/**', (route) => route.abort());
      const response = await page.goto(url);
      if (!url.startsWith('file:')) assert.equal(response.status(), 200);
      await page.waitForSelector('.slide.active', { timeout: 10000 });
      const sheets = await page.evaluate(async () => {
        await Promise.all(slides.map((s) => s.ready));
        return slides.map(({ image, section }) => ({
          src: image.src,
          width: image.naturalWidth,
          height: image.naturalHeight,
          background: getComputedStyle(section.querySelector('.crop')).backgroundImage,
        }));
      });
      assert.equal(sheets.length, 4);
      for (const [index, sheet] of sheets.entries()) {
        assert.equal(sheet.width, 2048);
        assert.equal(sheet.height, 2048);
        if (mode === 'online') assert.equal(new URL(sheet.src).hostname, 'images.higgs.ai');
        else
          assert.equal(
            sheet.src,
            new URL(
              'assets/images/' + ['berries', 'kiwi', 'banana', 'strawberry'][index] + '.webp',
              url,
            ).href,
          );
        assert(sheet.background.includes(sheet.src), sheet.background);
        await page.locator('nav button').nth(index).click();
        assert.equal(await page.evaluate(() => current), index);
      }
      assert.deepEqual(errors, []);
      console.log(kind, mode, '4/4');
      await page.close();
    }
  } finally {
    await browser.close();
  }
}
verify(process.argv[2] || 'chromium').catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
