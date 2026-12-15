const pw = require('playwright');
const assert = require('node:assert/strict');

const sizes = [
  [1440, 900],
  [1920, 1080],
  [390, 844],
  [360, 640],
  [844, 390],
  [320, 568],
  [768, 1024],
  [667, 375],
  [1024, 768],
];
const url = require('./url.cjs');
async function test(kind) {
  const b = await pw[kind].launch(kind === 'chromium' ? { channel: 'chrome' } : {});
  const errors = [];
  function check(p) {
    p.on('console', (m) => {
      if (m.type() === 'error') errors.push(m.text());
    })
      .on('pageerror', (e) => errors.push(e.message))
      .on('requestfailed', (q) => errors.push(q.failure()));
    p.setDefaultTimeout(7500);
  }
  try {
    const p = await b.newPage({
      viewport: { width: 1440, height: 900 },
      deviceScaleFactor: 2,
      reducedMotion: 'reduce',
    });
    check(p);
    await p.goto(url);
    await p.waitForSelector('.active');
    await p.evaluate(() => Promise.all(slides.map((s) => s.ready)));
    for (const [width, height] of sizes) {
      await p.setViewportSize({ width, height });
      await p.waitForTimeout(70);
      for (let i = 0; i < 4; i++) {
        await p.locator('nav button').nth(i).click();
        const problems = await p.evaluate((index) => {
          let issues = [];
          const expect = (ok, msg) => {
            if (!ok) issues.push(msg);
          };
          const box = (node) => node.getBoundingClientRect();
          const slide = slides[index],
            sec = slide.section;
          expect(
            !busy &&
              current === index &&
              document.querySelectorAll('.active').length === 1 &&
              tabs[index].getAttribute('aria-current') === 'true',
            'wrong slide',
          );
          expect(document.getAnimations().length === 0, 'motion');
          expect(slide.image.naturalWidth === 2048 && slide.image.naturalHeight === 2048, 'image');
          const color = getComputedStyle(sec).backgroundColor;
          expect(
            color ===
              [
                'rgb(194, 176, 220)',
                'rgb(180, 213, 138)',
                'rgb(243, 218, 138)',
                'rgb(242, 175, 192)',
              ][index],
            color,
          );
          const rect = box(slide.layers.bottle.firstChild);
          const frame = box(sec.firstChild);
          const u = parseFloat(root.style.getPropertyValue('--u'));
          const [x, y, w] = [
            [518, 138, 372],
            [504, 135, 403],
            [512, 135, 383],
            [512, 135, 386],
          ][index];
          expect(
            Math.abs(rect.left - frame.left - x * u) < 0.1 &&
              Math.abs(rect.top - frame.top - y * u) < 0.1 &&
              Math.abs(rect.width - w * u) < 0.1,
            'coords',
          );
          expect(
            sec.querySelectorAll('.fruit .crop').length === 5 &&
              sec.querySelectorAll('.corner .crop').length === 2 &&
              sec.querySelectorAll('.shadow i').length === 4,
            'elements',
          );
          expect(
            Math.abs(
              parseFloat(getComputedStyle(sec.querySelector('.corner .crop')).filter.slice(5)) -
                9 * u,
            ) < 0.01,
            'blur',
          );
          const title = slide.title,
            ts = parseFloat(title.style.fontSize);
          const { width, center } = metrics(title, ts, parseFloat(title.style.letterSpacing));
          expect(
            Math.abs(
              box(slide.marker).top -
                ctx.measureText('Н').actualBoundingBoxAscent / 2 -
                frame.top -
                403.5 * u,
            ) < 0.15,
            'cap',
          );
          expect(
            Math.abs(box(title).left + center - innerWidth / 2) < 0.15 &&
              width <= innerWidth + 0.01,
            'title',
          );
          const ui = Array.from(document.querySelectorAll('button,a')).map(box);
          ui.forEach((a, i) => {
            expect(
              a.left >= 0 && a.right <= innerWidth && a.top >= 0 && a.bottom <= innerHeight,
              'UI out ' + i,
            );
            ui.slice(i + 1).forEach((b) =>
              expect(
                a.bottom <= b.top || b.bottom <= a.top || a.left >= b.right || b.left >= a.right,
                'intersect ' + i,
              ),
            );
          });
          expect(root.scrollWidth === innerWidth && root.scrollHeight === innerHeight, 'overflow');
          expect(
            Math.abs(box(line).left - box(tabs[index]).left) < 1.1 &&
              Math.abs(box(line).width - box(tabs[index]).width) < 0.1,
            'line',
          );
          return issues;
        }, i);
        if (problems.length) errors.push([width, i, problems]);
        if (i === 0 && sizes.slice(0, 5).some((s) => s[0] === width))
          await p.screenshot({ path: 'test-results/' + kind + width + '.png', scale: 'css' });
      }
      console.log(kind, width, 'all states', errors.length);
    }
    for (const d of await p.locator('[data-demo]').all()) {
      await d.click();
      assert.equal(await p.locator('.notice').textContent(), 'Демонстрационная версия');
    }
    await p.locator('.logo').click();
    assert.equal(await p.evaluate(() => current), 0);
    await p.waitForTimeout(1900);
    assert.equal(await p.locator('.notice').textContent(), '');
    await p.close();
    const q = await b.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2 });
    check(q);
    await q.goto(url);
    await q.waitForSelector('.active');
    await q.evaluate(() => document.querySelector('.logo').click());
    console.log(
      'intro',
      await q.evaluate(() =>
        document.getAnimations().reduce((a, v) => {
          a[v.animationName] = (a[v.animationName] || 0) + 1;
          return a;
        }, {}),
      ),
    );
    await q.waitForTimeout(1700);
    const position = async (i) => {
      await q.waitForFunction((i) => !busy && current === i, i, { timeout: 2400 });
      assert(
        await q.evaluate(() =>
          [...document.querySelectorAll('.layer,.slide')].every(
            (e) => !e.style.transform && !e.style.clipPath,
          ),
        ),
      );
    };
    await q.locator('.prev').click();
    await q.waitForTimeout(280);
    console.log(
      'reverse',
      await q.evaluate(() => [
        target,
        slides[0].section.style.clipPath,
        slides[3].layers.corner.style.transform,
      ]),
    );
    await q.keyboard.press('ArrowRight');
    await position(3);
    await q.locator('.next').click();
    await position(0);
    await q.keyboard.press('ArrowRight');
    await position(1);
    await q.keyboard.press('ArrowLeft');
    await position(0);
    await q.locator('nav button').nth(3).click();
    await q.waitForTimeout(410);
    await q.setViewportSize({ width: 390, height: 844 });
    await position(3);
    async function drag(x, y) {
      await q.mouse.move(160, 400);
      await q.mouse.down();
      await q.mouse.move(160 + x, 400 + y, { steps: 6 });
      await q.mouse.up();
    }
    await drag(-100, 5);
    await position(0);
    await drag(90, 5);
    await position(3);
    await drag(45, 0);
    await drag(-77, 100);
    assert(await q.evaluate(() => current === 3 && !busy));
    await q.keyboard.press('ArrowRight');
    await q.waitForTimeout(300);
    await q.emulateMedia({ reducedMotion: 'reduce' });
    await position(0);
    await q.waitForTimeout(100);
    assert(await q.evaluate(() => document.getAnimations().length === 0));
    console.log(kind, 'interaction complete', errors);
    assert.deepEqual(errors, []);
  } finally {
    await b.close();
  }
}
test(process.argv[2] || 'chromium').catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
