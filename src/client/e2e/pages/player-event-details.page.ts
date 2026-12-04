import { Locator, Page } from '@playwright/test';

import { ButtonHarness, SelectHarness, SwitchHarness } from '../controls';

export class PlayerEventDetailsPage {
  public readonly info: Locator;
  public readonly games: Locator;
  public readonly registeredPlayers: Locator;
  public readonly externalLink: ButtonHarness;

  constructor(public readonly page: Page) {
    this.info = page.getByTestId('player-event-info');
    this.games = page.getByTestId('player-game');
    this.registeredPlayers = page.getByTestId('player-registration-name');
    this.externalLink = new ButtonHarness(page.getByTestId('player-event-external'));
  }

  public goto(eventId: string) {
    return this.page.goto(`/events/${eventId}`);
  }

  /** The registration row of the timeslot starting at `time`, e.g. `18:00`. */
  public timeslot(time: string) {
    const row = this.page.getByTestId('player-timeslot').filter({
      has: this.page.locator('span', { hasText: new RegExp(`^\\s*${time}\\s*$`) }),
    });
    return {
      row,
      register: new SwitchHarness(row.getByTestId('timeslot-register')),
      fallback: new SelectHarness(row.getByTestId('timeslot-fallback')),
    };
  }
}
