const pw = require('playwright');
const assert = require('node:assert/strict');
(async () => {
  const b = await pw.chromium.launch({ channel: 'chrome' });
  try {
    const c = await b.newContext({
      viewport: { width: 390, height: 844 },
      hasTouch: true,
      deviceScaleFactor: 2,
      reducedMotion: 'reduce',
    });
    const q = await c.newPage();
    await q.goto(require('./url.cjs'));
    await q.waitForSelector('.active');
    const origin = await q.evaluate(() => performance.now());
    await q.waitForFunction(() => current === 1, null, { timeout: 3500 });
    console.log('autoplay in reduce', await q.evaluate((t) => performance.now() - t, origin));
    const cdp = await c.newCDPSession(q);
    const swipe = async (x, end) => {
      for (const [type, loc] of [
        ['touchStart', 178],
        ['touchMove', x],
        [end, x],
      ])
        await cdp.send('Input.dispatchTouchEvent', {
          type,
          touchPoints: type === 'touchStart' || type === 'touchMove' ? [{ x: loc, y: 450 }] : [],
        });
    };
    await swipe(55, 'touchCancel');
    assert(await q.evaluate(() => current === 1 && !pointer));
    await swipe(50, 'touchEnd');
    assert(await q.evaluate(() => current === 2));
    await swipe(300, 'touchEnd');
    assert(await q.evaluate(() => current === 1));
    console.log('touch left/right + pointercancel passed');
    await q.waitForTimeout(6030);
    assert(await q.evaluate(() => current === 1));
    await q.waitForFunction(() => current === 2, null, { timeout: 2800 });
    console.log('resumed', await q.evaluate(() => performance.now() - lastAction));
    assert(await q.evaluate(() => performance.now() - lastAction >= 6000));
  } finally {
    await b.close();
  }
})();
