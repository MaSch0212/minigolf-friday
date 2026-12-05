import { Page } from '@playwright/test';

/** The height of what the dynamic island and the status bar cover on a current iPhone. */
export const ISLAND_HEIGHT = 59;

/**
 * Makes the page see the screen of a phone with a cutout at the top. Only Chromium can: WebKit
 * always reports empty safe areas in tests.
 */
export async function simulateTopCutout(page: Page) {
  const session = await page.context().newCDPSession(page);
  await session.send('Emulation.setSafeAreaInsetsOverride', {
    insets: { top: ISLAND_HEIGHT, topMax: ISLAND_HEIGHT },
  });
}
