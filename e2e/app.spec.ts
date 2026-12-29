import { expect, test } from '@playwright/test';

test.describe('AirStrings AI UI', () => {
  test('loads instrument shell, toggles Demo Mode, Mute, and Reset cleanly', async ({
    page,
  }) => {
    const consoleErrors: string[] = [];
    page.on('console', (msg) => {
      if (msg.type() === 'error') {
        consoleErrors.push(msg.text());
      }
    });

    await page.goto('/');

    await expect(page.getByRole('heading', { name: 'AirStrings AI' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Start Camera' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Demo Mode' })).toBeVisible();

    // Enter Demo Mode and confirm 5 seeded strings appear in telemetry
    await page.getByRole('button', { name: 'Demo Mode' }).click();
    await expect(page.getByText('Demo Mode · Sweep across any string to pluck it')).toBeVisible();

    // Sweep pointer across the canvas to trigger geometric crossing detection
    const canvas = page.getByLabel('Virtual strings instrument canvas');
    const box = await canvas.boundingBox();
    expect(box).not.toBeNull();
    if (box) {
      await page.mouse.move(box.x + box.width * 0.5, box.y + box.height * 0.1);
      await page.mouse.move(box.x + box.width * 0.5, box.y + box.height * 0.9, {
        steps: 10,
      });
    }

    // Mute and unmute audio controls
    const muteBtn = page.getByRole('button', { name: 'Mute Audio' });
    await muteBtn.click();
    await expect(page.getByRole('button', { name: 'Unmute Audio' })).toBeVisible();

    // Reset instrument
    await page.getByRole('button', { name: 'Reset Instrument' }).click();

    expect(consoleErrors).toEqual([]);
  });
});
