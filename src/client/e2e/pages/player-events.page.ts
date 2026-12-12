import { Locator, Page } from '@playwright/test';

export class PlayerEventsPage {
  public readonly greeting: Locator;
  public readonly current: Locator;
  public readonly past: Locator;

  constructor(public readonly page: Page) {
    this.greeting = page.getByTestId('player-greeting');
    this.current = page.getByTestId('player-events-current').getByTestId('player-event');
    this.past = page.getByTestId('player-events-past').getByTestId('player-event');
  }

  public goto() {
    return this.page.goto('/events');
  }
}
