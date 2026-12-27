// Drive the built site in Chromium or BROWSER=webkit: node tests/smoke.cjs
// BASE=https://tm-59.github.io checks the published site.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const playwright = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const serve = require('./server.cjs');

const SAVE = process.env.SHOTS;
const exhibits = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'exhibits.json'), 'utf8')).exhibits;
const VIEWS = {
  desktop: { viewport: { width: 1280, height: 900 } },
  phone: { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true },
  dark: { viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true, colorScheme: 'dark' },
};

// WCAG contrast of every text element against the nearest painted background.
const contrast = () => {
  const channel = (c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
  const parse = (text) => (text.match(/[\d.]+/g) || []).map(Number);
  const light = ([r, g, b]) => 0.2126 * channel(r / 255) + 0.7152 * channel(g / 255) + 0.0722 * channel(b / 255);
  const low = [];
  for (const element of document.querySelectorAll('h1,h2,h3,h4,p,a,dt,dd,li,label,button')) {
    if (!element.textContent.trim() || element.disabled) continue;
    let ground = element;
    while (ground && [0].includes(parse(getComputedStyle(ground).backgroundColor)[3])) ground = ground.parentElement;
    const [a, b] = [light(parse(getComputedStyle(element).color)), light(parse(getComputedStyle(ground || document.body).backgroundColor))];
    const ratio = (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
    if (ratio < 4.5) low.push(`${element.tagName} ${element.textContent.trim().slice(0, 20)} ${ratio.toFixed(2)}`);
  }
  return low;
};

async function front(browser, base, view, lang) {
  const context = await browser.newContext(VIEWS[view]);
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (error) => errors.push(String(error)));
  page.on('request', (request) => { if (!request.url().startsWith(base)) errors.push(`outside: ${request.url()}`); });
  page.on('response', (response) => { if (response.status() >= 400) errors.push(`${response.status()} ${response.url()}`); });
  await page.goto(base + (lang === 'ja' ? '/ja/' : '/'));
  assert.equal(await page.locator('html').getAttribute('lang'), lang);
  await page.locator('#send:enabled').waitFor();
  const percent = async (id) => Number((await page.locator(id).textContent()).replace(' %', ''));
  // The wave must do what theory says, below and above its own energy.
  for (const height of view === 'desktop' ? ['0.6', '0.9'] : ['0.6']) {
    await page.locator('#wall').fill(height);
    const theory = await percent('#theory');
    await page.locator('#send').click();
    await page.waitForFunction(() => {
      const read = (id) => Number(document.getElementById(id).textContent.replace(' %', ''));
      return read('through') + read('back') > 99.9 && read('through') > 0.05;
    }, undefined, { timeout: 30000 });
    if (SAVE && height === '0.6') await page.screenshot({ path: `${SAVE}/${view}-${lang}.png`, fullPage: true });
    await page.waitForTimeout(1500);
    const through = await percent('#through');
    assert.ok(Math.abs(through - theory) < 1.5, `height ${height}: ${through} % against theory ${theory} %`);
    console.log(`${view} ${lang}: height ${height}, through ${through} %, theory ${theory} %`);
  }
  for (const image of await page.locator('article img').all()) {
    await image.scrollIntoViewIfNeeded();
    await page.waitForFunction((element) => element.complete && element.naturalWidth > 0, await image.elementHandle());
  }
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'sideways scroll');
  assert.deepEqual(await page.evaluate(contrast), [], 'contrast');
  const small = await page.evaluate(() => [...document.querySelectorAll('button,input,header a,.go a')]
    .filter((element) => element.getBoundingClientRect().height < 44).map((element) => element.outerHTML.slice(0, 80)));
  assert.deepEqual(small, [], 'targets under 44 px');
  assert.deepEqual(errors, []);
  await context.close();
}

async function exhibit(browser, base, id, lang) {
  const page = await browser.newPage(VIEWS.phone);
  const errors = [];
  page.on('pageerror', (error) => errors.push(String(error)));
  page.on('request', (request) => { if (!request.url().startsWith(base)) errors.push(`outside: ${request.url()}`); });
  page.on('response', (response) => { if (response.status() >= 400) errors.push(`${response.status()} ${response.url()}`); });
  await page.goto(`${base}/${lang === 'ja' ? 'ja/' : ''}`);
  await page.locator(`#${id} .button`).click();
  await page.waitForURL(`**/play/${id}/**`);
  await page.waitForLoadState('networkidle');
  assert.equal(await page.locator('html').getAttribute('lang'), lang, `${id} opens in ${lang}`);
  assert.deepEqual(errors, [], id);
  await page.close();
  console.log(`exhibit ${id} ${lang}: opens, no errors, nothing loaded from outside`);
}

(async () => {
  const { server, base } = process.env.BASE ? { base: process.env.BASE } : await serve();
  const engine = process.env.BROWSER || 'chromium';
  const browser = await playwright[engine].launch();
  try {
    const missing = await (await browser.newPage()).goto(`${base}/nowhere`);
    assert.equal(missing.status(), 404);
    await Promise.all([
      ...Object.keys(VIEWS).flatMap((view) => ['en', 'ja'].map((lang) => front(browser, base, view, lang))),
      ...exhibits.flatMap(({ id }) => ['en', 'ja'].map((lang) => exhibit(browser, base, id, lang))),
    ]);
    console.log(`${engine}: pass`);
  } finally {
    await browser.close();
    server?.close();
  }
})().catch((error) => { console.error(error); process.exit(1); });
