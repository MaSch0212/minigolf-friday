import { Locator } from '@playwright/test';

import { ButtonHarness, DialogHarness, ListBoxHarness } from '../controls';

/** The dialog to edit the groups of a started or startable event. */
export class GroupsDialog extends DialogHarness {
  public readonly groups: Locator = this.page.getByTestId('groups-group');
  public readonly addOptions = new ListBoxHarness(this.page.getByTestId('group-add-options'));
  public readonly moveOptions = new ListBoxHarness(this.page.getByTestId('group-move-options'));
  public readonly save = new ButtonHarness(this.page.getByTestId('groups-save'));

  public group(code: string) {
    const group = this.groups.filter({ hasText: code });
    return {
      players: group.getByTestId('group-player'),
      addPlayer: new ButtonHarness(group.getByTestId('group-player-add')),
      editPlayer: (alias: string) =>
        new ButtonHarness(
          group
            .getByTestId('group-player')
            .filter({ hasText: alias })
            .getByTestId('group-player-edit')
        ),
    };
  }
}
