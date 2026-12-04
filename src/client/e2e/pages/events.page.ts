import { Locator, Page } from '@playwright/test';

import { ButtonHarness, CalendarHarness, DialogHarness } from '../controls';

class CreateEventDialog extends DialogHarness {
  public readonly date = new CalendarHarness(this.page.getByTestId('event-date'));
  public readonly deadline = new CalendarHarness(this.page.getByTestId('event-deadline'));
  public readonly save = new ButtonHarness(this.page.getByTestId('event-save'));
}

export class EventsPage {
  public readonly rows: Locator;
  public readonly add: ButtonHarness;
  public readonly dialog: CreateEventDialog;

  constructor(public readonly page: Page) {
    this.rows = page.getByTestId('events-row');
    this.add = new ButtonHarness(page.getByTestId('events-add'));
    this.dialog = new CreateEventDialog(page.getByTestId('event-dialog'));
  }

  public goto() {
    return this.page.goto('/manage/events');
  }
}
