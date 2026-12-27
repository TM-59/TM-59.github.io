// Take the three pictures on the front page from the exhibits themselves: node tests/shots.cjs
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const serve = require('./server.cjs');

const OUT = path.join(__dirname, '..', 'docs', 'shots');
(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const { server, base } = await serve();
  const browser = await chromium.launch();
  const open = async (name) => {
    const page = await browser.newPage({ viewport: { width: 1280, height: 900 }, deviceScaleFactor: 1.5 });
    await page.goto(`${base}/play/${name}/`);
    return page;
  };
  // exhibit, picture, the button that starts it, seconds to wait, what to photograph
  await Promise.all([
    ['quantum-hopper', 'slits', '#sl-send', 17, '#sl-wave >> xpath=..'],
    ['gravity-well', 'transfer', '#demo', 9, '#map'],
    ['field-ripple', 'collide', '#collide-run', 15, '#collide-map'],
  ].map(async ([name, file, button, seconds, subject]) => {
    const page = await open(name);
    if (name === 'field-ripple') await page.locator('#collide-open').click();
    await page.locator(button).click();
    for (const hint of await page.locator('[id$=coach-skip]').all()) if (await hint.isVisible()) await hint.click();
    await page.waitForTimeout(seconds * 1000);
    await page.locator(subject).evaluate((element) => element.scrollIntoView({ block: 'center' }));
    await page.locator(subject).screenshot({ path: path.join(OUT, `${file}.jpg`), type: 'jpeg', quality: 84 });
    await page.close();
  }));
  await browser.close();
  server.close();
})();
