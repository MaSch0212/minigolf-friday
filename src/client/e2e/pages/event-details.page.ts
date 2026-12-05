import { Locator, Page } from '@playwright/test';

import { ButtonHarness, ConfirmDialogHarness, DialogHarness, InputHarness } from '../controls';
import { GroupsDialog } from './groups.dialog';
import { TimeslotDialog } from './timeslot.dialog';

class LinkDialog extends DialogHarness {
  public readonly url = new InputHarness(this.page.getByTestId('link-input'));
  public readonly save = new ButtonHarness(this.page.getByTestId('link-save'));
}

export class EventDetailsPage {
  public readonly info: Locator;
  public readonly timeslots: Locator;
  public readonly groups: Locator;
  public readonly builtInAdminHint: Locator;
  public readonly commit: ButtonHarness;
  public readonly start: ButtonHarness;
  public readonly addTimeslot: ButtonHarness;
  public readonly buildGroups: ButtonHarness;
  public readonly editGroups: ButtonHarness;
  public readonly editLink: ButtonHarness;
  public readonly openLink: ButtonHarness;
  public readonly delete: ButtonHarness;
  public readonly timeslotDialog: TimeslotDialog;
  public readonly groupsDialog: GroupsDialog;
  public readonly linkDialog: LinkDialog;
  public readonly confirm: ConfirmDialogHarness;

  constructor(public readonly page: Page) {
    const button = (testId: string) => new ButtonHarness(page.getByTestId(testId));
    this.info = page.getByTestId('event-info');
    this.timeslots = page.getByTestId('event-timeslot');
    this.groups = page.getByTestId('event-group');
    this.builtInAdminHint = page.getByTestId('groups-built-in-admin');
    this.commit = button('event-commit');
    this.start = button('event-start');
    this.addTimeslot = button('timeslot-add');
    this.buildGroups = button('groups-build');
    this.editGroups = button('groups-edit');
    this.editLink = button('event-link-edit');
    this.openLink = button('event-link-open');
    this.delete = button('event-delete');
    this.timeslotDialog = new TimeslotDialog(page.getByTestId('timeslot-dialog'));
    this.groupsDialog = new GroupsDialog(page.getByTestId('groups-dialog'));
    this.linkDialog = new LinkDialog(page.getByTestId('link-dialog'));
    this.confirm = new ConfirmDialogHarness(page.getByTestId('confirm-dialog'));
  }

  public goto(eventId: string) {
    return this.page.goto(`/manage/events/${eventId}`);
  }
  public editTimeslot(time: string) {
    return new ButtonHarness(this.timeslots.filter({ hasText: time }).getByTestId('timeslot-edit'));
  }
  public openTimeslot(time: string) {
    return this.timeslots.filter({ hasText: time }).getByTestId('event-timeslot-link').click();
  }
}
