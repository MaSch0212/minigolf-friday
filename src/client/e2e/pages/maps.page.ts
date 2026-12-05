import { Locator, Page } from '@playwright/test';

import { ButtonHarness, ConfirmDialogHarness, DialogHarness, InputHarness } from '../controls';

class MapDialog extends DialogHarness {
  public readonly name = new InputHarness(this.page.getByTestId('map-name'));
  public readonly save = new ButtonHarness(this.page.getByTestId('map-save'));
}

export class MapsPage {
  public readonly filter: InputHarness;
  public readonly add: ButtonHarness;
  public readonly rows: Locator;
  public readonly dialog: MapDialog;
  public readonly confirm: ConfirmDialogHarness;

  constructor(public readonly page: Page) {
    this.filter = new InputHarness(page.getByTestId('maps-filter'));
    this.add = new ButtonHarness(page.getByTestId('maps-add'));
    this.rows = page.getByTestId('map-row');
    this.dialog = new MapDialog(page.getByTestId('map-dialog'));
    this.confirm = new ConfirmDialogHarness(page.getByTestId('confirm-dialog'));
  }

  public goto() {
    return this.page.goto('/manage/maps');
  }
  public editButton(name: string) {
    return new ButtonHarness(this.row(name).getByTestId('map-edit'));
  }
  public deleteButton(name: string) {
    return new ButtonHarness(this.row(name).getByTestId('map-delete'));
  }
  private row(name: string) {
    return this.rows.filter({ hasText: name });
  }
}
