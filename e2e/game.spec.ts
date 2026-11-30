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
    // y = -36.8 is the sub's idle cruise height at x = 9 (seabed -39.3, + 2.5), so it doesn't sink out of line.
    c.position.set(0, -36.8, 0);
    g.sub.position.set(9, -36.8, 0);
    g.subState.yaw = Math.PI;
    g.subState.pitch = 0;
    g.subState.speed = 0;
    for (const o of g.creatures) if (o !== c) o.position.set(110, -20, 110);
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
    for (const o of g.creatures) if (o !== c) o.position.set(110, -20, 110);
    g.sub.position.set(8, -40.2, 0);
    g.subState.yaw = Math.PI;
    g.subState.pitch = 0;
    g.subState.speed = 0;
  });
  await page.waitForTimeout(2000);
  await expect(page.locator('#screen-name')).toHaveText('Sponge');
  await page.screenshot({ path: 'shots/7-flora.png' });
});

test('the meter shows the action in front of you', async ({ page }) => {
  await page.goto('/');
  await dive(page, 'clay-bay');
  await page.evaluate(() => {
    const g = (window as any).__jsub;
    const a = g.creatures.find((x: any) => x.sp.id === 'ammonite');
    const b = g.creatures.find((x: any) => x.sp.id === 'seaweed');
    for (const o of g.creatures) if (o !== a && o !== b) o.position.set(110, -20, 110);
    a.update = b.update = () => {};
    a.position.set(-3, -38, -20);
    b.position.set(3, -40, -20);
    a.target = b;
    a.mood = 'graze';
    g.sub.position.set(0, -37, 0);
    g.subState.yaw = Math.PI / 2;
    g.subState.pitch = 0;
  });
  await expect(page.locator('#meter')).toHaveText('🌿', { timeout: 15_000 });
  await page.locator('#dash').screenshot({ path: 'shots/11-dials.png' });
});

test('the sea wraps around, and regions switch', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('/');
  await dive(page, 'clay-bay');
  // Far beyond the tile (250 m): the floor and the creatures are still all around.
  await page.evaluate(() => {
    const g = (window as any).__jsub;
    g.sub.position.set(1010, -30, -520);
    g.subState.yaw = 0;
  });
  await expect
    .poll(() =>
      page.evaluate(() => {
        const g = (window as any).__jsub;
        const p = g.sub.position;
        return g.creatures.every((c: any) => Math.abs(c.position.x - p.x) <= 126 && Math.abs(c.position.z - p.z) <= 126);
      }),
    { timeout: 15_000 },
  )
    .toBe(true);
  await page.waitForTimeout(1000);
  await page.screenshot({ path: 'shots/8-far-away.png' });
  await page.click('#map');
  await page.screenshot({ path: 'shots/10-menu-again.png' });
  await dive(page, 'shell-shallows');
  expect(await page.evaluate(() => (window as any).__jsub.region)).toBe('shell-shallows');
  await page.waitForTimeout(1500);
  await page.screenshot({ path: 'shots/9-shell-shallows.png' });
  expect(errors).toEqual([]);
});
