import { BrowserContext } from '@playwright/test';

/** Switches the animations of the app's controls off, see `animationsDisabled` in the app. */
export function disableAnimations(context: BrowserContext) {
  return context.addInitScript(() => {
    (window as Window & { appDisableAnimations?: boolean }).appDisableAnimations = true;
  });
}
