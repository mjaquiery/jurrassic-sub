import { expect, test, type Page } from '@playwright/test';

/** Pick a dive site and wait for the loading screen to go. */
async function dive(page: Page, region: string) {
  await page.click(`[data-region="${region}"]`);
  await expect(page.locator('#loading')).toBeHidden();
  await expect(page.locator('#hud')).toBeVisible();
}

test('dive, find a creature, read about it', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));

  await page.goto('/');
  await expect(page.locator('.region')).toHaveCount(3);
  await expect(page.locator('#version')).toHaveText(/^v\d+\.\d+\.\d+$/);
  await page.screenshot({ path: 'shots/1-start.png' });
  await dive(page, 'clay-bay');
  await expect(page.locator('#start')).toBeHidden();

  // Steer by dragging; the sub should move.
  const before = await page.evaluate(() => (window as any).__jsub.sub.position.x);
  const vp = page.viewportSize()!;
  await page.mouse.move(vp.width / 2, vp.height / 2);
  await page.mouse.down();
  await page.mouse.move(vp.width * 0.7, vp.height / 2, { steps: 5 });
  await page.waitForTimeout(1500);
  await page.mouse.up();
  const after = await page.evaluate(() => (window as any).__jsub.sub.position.x);
  expect(after).not.toBe(before);
  await page.screenshot({ path: 'shots/2-swimming.png' });

  // Park the sub facing a frozen Cryptoclidus: its portrait should appear.
  await page.evaluate(() => {
    const g = (window as any).__jsub;
    const c = g.creatures.find((x: any) => x.sp.id === 'cryptoclidus');
    c.update = () => {};
    // y = -37.2 is the sub's idle cruise height at x = 9 (seabed -39, + 1.8), so it doesn't sink out of line.
    c.position.set(0, -37.2, 0);
    g.sub.position.set(9, -37.2, 0);
    g.subState.yaw = Math.PI;
    g.subState.pitch = 0;
    g.subState.speed = 0;
    for (const o of g.creatures) if (o !== c) o.position.set(500, -20, 500);
  });
  await page.waitForTimeout(2500);
  await expect(page.locator('#screen.live')).toBeVisible();
  await expect(page.locator('#screen-name')).toHaveText('Cryptoclidus');
  await page.screenshot({ path: 'shots/3-identified.png' });

  await page.click('#screen');
  await expect(page.locator('#info')).toBeVisible();
  expect(await page.locator('#info-facts li').count()).toBeGreaterThanOrEqual(3);
  await page.screenshot({ path: 'shots/4-info.png' });
  await page.click('#info-close');
  await expect(page.locator('#info')).toBeHidden();

  // Tapping the creature makes it react.
  await page.mouse.click(vp.width / 2, vp.height / 2 + 20);
  await page.waitForTimeout(600);
  await page.screenshot({ path: 'shots/5-tapped.png' });

  expect(errors).toEqual([]);
});

test('every portrait renders', async ({ page }) => {
  await page.goto('/');
  await dive(page, 'clay-bay');
  await page.evaluate(() => {
    const g = (window as any).__jsub;
    // Line the whole cast up in front of the camera for a gallery shot.
    g.creatures.filter((c: any) => !c.flora).forEach((c: any, i: number) => {
      c.update = () => {};
      c.position.set(-25 + (i % 9) * 6, -20 + Math.floor(i / 9) * 7, 20 - Math.floor(i / 9) * 6);
    });
    g.sub.position.set(0, -20, 50);
    g.subState.yaw = Math.PI / 2;
  });
  await page.waitForTimeout(2000);
  await page.screenshot({ path: 'shots/6-cast.png' });
});

test('plants can be inspected too', async ({ page }) => {
  await page.goto('/');
  await dive(page, 'clay-bay');
  await page.evaluate(() => {
    const g = (window as any).__jsub;
    const c = g.creatures.find((x: any) => x.sp.id === 'sponge');
    c.update = () => {};
    // The sea floor at the origin is at y = -42; a sponge there is about 4 m tall.
    c.position.set(0, -40, 0);
    for (const o of g.creatures) if (o !== c) o.position.set(500, -20, 500);
    g.sub.position.set(8, -40.2, 0);
    g.subState.yaw = Math.PI;
    g.subState.pitch = 0;
    g.subState.speed = 0;
  });
  await page.waitForTimeout(2000);
  await expect(page.locator('#screen-name')).toHaveText('Sponge');
  await page.screenshot({ path: 'shots/7-flora.png' });
});

test('boundary wall shows at the edge, and regions switch', async ({ page }) => {
  await page.goto('/');
  await dive(page, 'clay-bay');
  await page.evaluate(() => {
    const g = (window as any).__jsub;
    g.sub.position.set(115, -20, 0);
    g.subState.yaw = 0;
    g.subState.pitch = 0;
    g.subState.speed = 0;
    for (const o of g.creatures) o.position.set(0, -20, 500);
  });
  await page.waitForTimeout(1500);
  await page.screenshot({ path: 'shots/8-boundary.png' });
  // Drive into the wall: it should bounce us back inwards.
  await page.evaluate(() => {
    const g = (window as any).__jsub;
    g.sub.position.set(124.9, -30, 0);
    g.subState.yaw = 0;
    g.subState.speed = 7;
  });
  // Software WebGL can be a few frames per second, so poll rather than wait a fixed time.
  await expect.poll(() => page.evaluate(() => Math.cos((window as any).__jsub.subState.yaw)), { timeout: 15_000 }).toBeLessThan(0);
  await page.click('#map');
  await page.screenshot({ path: 'shots/10-menu-again.png' });
  await dive(page, 'shell-shallows');
  expect(await page.evaluate(() => (window as any).__jsub.region)).toBe('shell-shallows');
  await page.waitForTimeout(1500);
  await page.screenshot({ path: 'shots/9-shell-shallows.png' });
});
