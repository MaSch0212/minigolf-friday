declare global {
  interface Window {
    /** Set by the browser tests before the app starts. */
    appDisableAnimations?: boolean;
  }
}

/**
 * A dialog that animates out stays visible after it has closed. A test is fast enough to take it
 * for the next one and type into it.
 */
export function animationsDisabled() {
  return window.appDisableAnimations === true;
}
