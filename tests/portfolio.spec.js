import { test, expect } from '@playwright/test';

const STOPS = ['path', 'dive', 'room', 'builder', 'realtime', 'speed', 'integrations', 'payments', 'courses', 'arcade'];
let errors;

test.beforeEach(async ({ page }) => {
  errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => m.type() === 'error' && !m.text().includes('favicon') && errors.push(m.text()));
  await page.goto('/');
});
test.afterEach(() => expect(errors).toEqual([]));

const goTo = (page, id, part = 0.35) =>
  page.evaluate(([i, p]) => { const e = document.getElementById(i); scrollTo(0, e.offsetTop + (e.offsetHeight - innerHeight) * p); }, [id, part]);
const shot = (page, info, name) => page.screenshot({ path: `screenshots/${info.project.name}/${name}.png`, timeout: 60_000 });

test('loader counts up, then the name forms', async ({ page }, info) => {
  await expect(page.locator('#count')).toHaveText('100', { timeout: 40_000 });
  await expect(page.locator('#name')).toHaveCSS('opacity', '1', { timeout: 40_000 });
  await shot(page, info, '00-name');
});

for (const [n, id] of STOPS.entries()) {
  test(`scene ${id} shows its title and draws in 3D`, async ({ page }, info) => {
    await goTo(page, id);
    await expect(page.locator(`#${id} > div`)).toHaveCSS('opacity', '1', { timeout: 40_000 });
    await expect(page.locator(`#${id} h2`)).toBeInViewport();
    await page.waitForTimeout(1500);
    const image = await shot(page, info, `${String(n + 1).padStart(2, '0')}-${id}`);
    expect(image.length, `${id} looks blank`).toBeGreaterThan(40_000);
  });
}

test('scrolling back and forth keeps working', async ({ page }) => {
  for (const id of ['arcade', 'home', 'speed', 'contact', 'room']) { await goTo(page, id); await page.waitForTimeout(500); }
  await expect(page.locator('#room > div')).toHaveCSS('opacity', '1', { timeout: 40_000 });
});

test('lamp cord switches night and day', async ({ page }, info) => {
  await goTo(page, 'room');
  await expect(page.locator('#cord')).toHaveClass(/on/, { timeout: 40_000 });
  await page.locator('#cord').click();
  await expect(page.locator('#cord')).toHaveAttribute('aria-pressed', 'true');
  await page.waitForTimeout(3000);
  await shot(page, info, '11-room-day');
  await page.locator('#cord').click();
  await expect(page.locator('#cord')).toHaveAttribute('aria-pressed', 'false');
});

test('cricket game plays', async ({ page }) => {
  await goTo(page, 'arcade', 0.6);
  const play = page.locator('#play');
  await play.click({ timeout: 40_000 });
  await expect(play).toHaveText('Swing');
  await expect(page.locator('#score')).toContainText('so far', { timeout: 90_000 }); // first ball bowled and scored
});

test('page fits the screen and links are right', async ({ page }, info) => {
  const extra = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(extra).toBeLessThanOrEqual(0);
  await expect(page.locator('.hang.li')).toHaveAttribute('href', /linkedin\.com\/in\/ahathyan/);
  await expect(page.locator('.hang.gh')).toHaveAttribute('href', /github\.com\/ahathyan/);
  await expect(page.locator('.hang.mail')).toHaveAttribute('href', 'mailto:ahathiahathyan@gmail.com');
  await expect(page.locator('#civic .btn')).toHaveAttribute('href', 'https://ahathyan.github.io/civic-exploded/');
  for (const id of ['about', 'systems', 'civic', 'experience', 'skills', 'contact']) {
    await page.evaluate((i) => document.getElementById(i).scrollIntoView(), id);
    await page.waitForTimeout(400);
    await shot(page, info, `12-${id}`);
  }
});

test('jumping from the room to contact clears the room overlays', async ({ page }) => {
  await goTo(page, 'room');
  await expect(page.locator('#tags')).toHaveClass(/on/, { timeout: 40_000 });
  await page.locator('.talk').click();
  await expect(page.locator('#tags')).not.toHaveClass(/on/, { timeout: 40_000 });
  await expect(page.locator('#cord')).not.toHaveClass(/on/);
  await expect(page.locator('#count')).toHaveCSS('opacity', '0');
});

test('phone menu opens, jumps and closes', async ({ page }, info) => {
  test.skip(info.project.name !== 'phone', 'the full nav shows on desktop');
  const nav = page.locator('#menu'), burger = page.locator('#burger');
  await expect(nav).toBeHidden();
  await burger.click();
  await expect(nav).toBeVisible();
  await shot(page, info, '13-menu');
  await page.keyboard.press('Escape');
  await expect(nav).toBeHidden();
  await burger.click();
  await nav.getByText('About').click();
  await expect(nav).toBeHidden();
  await expect(page.locator('#about h2')).toBeInViewport();
});

test.describe('without WebGL', () => {
  test('text stays usable and 3D-only controls are gone', async ({ page }, info) => {
    await page.addInitScript(() => {
      const real = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function (type, ...rest) { return /webgl/.test(type) ? null : real.call(this, type, ...rest); };
    });
    await page.reload();
    await expect(page.locator('#count')).toHaveCount(0, { timeout: 40_000 });
    await expect(page.locator('#play')).toHaveCount(0);
    await expect(page.locator('#score')).toContainText('needs 3D');
    await goTo(page, 'builder');
    await expect(page.locator('#builder h2')).toBeInViewport();
    await shot(page, info, '14-no-webgl');
    await page.locator('.talk').click();
    await expect(page.locator('#bar')).toHaveClass(/solid/);
    errors = errors.filter((e) => !e.includes('WebGL')); // three.js reports the missing context itself
  });
});

test('motion blur and glow draw without errors', async ({ page }, info) => {
  await page.goto('/?fx=on');
  await expect(page.locator('html')).toHaveAttribute('data-fx', 'on', { timeout: 40_000 });
  await goTo(page, 'courses');
  await expect(page.locator('#courses > div')).toHaveCSS('opacity', '1', { timeout: 60_000 });
  const image = await shot(page, info, '15-effects');
  expect(image.length, 'effects frame looks blank').toBeGreaterThan(40_000);
});

test('statement lights up as it is read', async ({ page }) => {
  const last = page.locator('#statement span').last();
  await page.evaluate(() => scrollTo(0, document.querySelector('#statement').getBoundingClientRect().top + scrollY - innerHeight * 0.8));
  await expect(last).toHaveCSS('opacity', '0.2');
  await page.evaluate(() => { const b = document.querySelector('#statement').getBoundingClientRect(); scrollTo(0, b.bottom + scrollY - innerHeight * 0.4); });
  await expect(last).toHaveCSS('opacity', '1');
});

const system = async (page, tab) => {
  await page.locator('#systems .tabs').scrollIntoViewIfNeeded();
  await page.getByRole('tab', { name: tab }).click();
  const panel = page.getByRole('tabpanel');
  await panel.locator('.stage').evaluate((e) => e.scrollIntoView({ block: 'center' }));
  return { panel, total: (i) => panel.locator('.readout dd').nth(i) };
};

test('payments model: a retry makes a second order only without the key', async ({ page }) => {
  const { panel, total } = await system(page, 'Payments');
  await expect(total(1)).toHaveText('1', { timeout: 20_000 }); // plays once by itself
  await panel.getByRole('button', { name: 'Deliver it again' }).click();
  await expect(panel.getByRole('status')).toContainText('Still one order', { timeout: 20_000 });
  await expect(total(0)).toHaveText('2');
  await expect(total(1)).toHaveText('1');
  await panel.getByRole('button', { name: 'No key check' }).click();
  await panel.getByRole('button', { name: 'Deliver the webhook' }).click();
  await panel.getByRole('button', { name: 'Deliver it again' }).click();
  await expect(total(1)).toHaveText('2', { timeout: 20_000 });
});

test('AI jobs model: times out in the request, finishes on the queue', async ({ page }) => {
  const { panel, total } = await system(page, 'AI jobs');
  await expect(total(1)).toHaveText('1', { timeout: 40_000 });
  await expect(total(0)).toHaveText('0');
  await expect(panel.getByRole('status')).toContainText('Flexi Realtime told the page');
  await panel.getByRole('button', { name: 'In the request' }).click();
  await panel.getByRole('button', { name: 'Build a website' }).click();
  await expect(total(0)).toHaveText('1', { timeout: 40_000 });
  await expect(total(1)).toHaveText('0');
});

test('realtime model: sockets connect once, polling keeps asking', async ({ page }) => {
  const { panel, total } = await system(page, 'Realtime');
  await expect(total(1)).toHaveText('3', { timeout: 20_000 });
  await expect(total(0)).toHaveText('3');
  await panel.getByRole('button', { name: 'Polling' }).click();
  await expect.poll(async () => +(await total(0).textContent()), { timeout: 30_000 }).toBeGreaterThan(6);
});

test('résumé downloads from the opening screen and from contact', async ({ page }) => {
  await expect(page.locator('#name')).toHaveCSS('opacity', '1', { timeout: 40_000 });
  for (const place of ['.foot', '.addr']) {
    const link = page.locator(place).getByRole('link', { name: 'Download résumé' });
    if (place === '.addr') await link.scrollIntoViewIfNeeded();
    const [file] = await Promise.all([page.waitForEvent('download'), link.click()]);
    expect(file.suggestedFilename()).toBe('Ahathyan-Thiruchelvam-Resume.pdf');
    expect(await file.failure()).toBeNull();
  }
});
