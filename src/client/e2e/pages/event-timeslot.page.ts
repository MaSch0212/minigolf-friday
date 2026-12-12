import { Locator, Page } from '@playwright/test';

import {
  AccordionHarness,
  ButtonHarness,
  ConfirmDialogHarness,
  ListBoxHarness,
  SelectHarness,
  ToastHostHarness,
} from '../controls';

export class EventTimeslotPage {
  public readonly preconfigurations: AccordionHarness;
  public readonly addPreconfiguration: ButtonHarness;
  public readonly deletePreconfiguration: ButtonHarness;
  public readonly preconfiguredPlayers: Locator;
  public readonly preconfiguredPlayerSelect: SelectHarness;
  public readonly removePreconfiguredPlayer: ButtonHarness;
  public readonly registeredPlayers: Locator;
  public readonly addRegisteredPlayer: ButtonHarness;
  public readonly registeredPlayerOptions: ListBoxHarness;
  public readonly delete: ButtonHarness;
  public readonly confirm: ConfirmDialogHarness;
  public readonly toasts: ToastHostHarness;

  constructor(public readonly page: Page) {
    const button = (testId: string) => new ButtonHarness(page.getByTestId(testId));
    this.preconfigurations = new AccordionHarness(page.getByTestId('preconfig-list'));
    this.addPreconfiguration = button('preconfig-add');
    this.deletePreconfiguration = button('preconfig-delete');
    this.preconfiguredPlayers = page.getByTestId('preconfig-player');
    this.preconfiguredPlayerSelect = new SelectHarness(page.getByTestId('preconfig-player-select'));
    this.removePreconfiguredPlayer = button('preconfig-player-remove');
    this.registeredPlayers = page.getByTestId('registered-player');
    this.addRegisteredPlayer = button('registered-add');
    this.registeredPlayerOptions = new ListBoxHarness(page.getByTestId('registered-options'));
    this.delete = button('timeslot-delete');
    this.confirm = new ConfirmDialogHarness(page.getByTestId('confirm-dialog'));
    this.toasts = new ToastHostHarness(page);
  }

  public goto(eventId: string, timeslotId: string) {
    return this.page.goto(`/manage/events/${eventId}/timeslots/${timeslotId}`);
  }
  public removeRegisteredPlayer(alias: string) {
    return new ButtonHarness(
      this.registeredPlayers.filter({ hasText: alias }).getByTestId('registered-remove')
    );
  }
}
