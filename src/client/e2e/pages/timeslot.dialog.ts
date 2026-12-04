import {
  ButtonHarness,
  TimeInputHarness,
  DialogHarness,
  SelectHarness,
  SwitchHarness,
} from '../controls';

/** The dialog to create and edit a timeslot; only one instance is open at a time. */
export class TimeslotDialog extends DialogHarness {
  public readonly time = new TimeInputHarness(this.page.getByTestId('timeslot-time'));
  public readonly map = new SelectHarness(this.page.getByTestId('timeslot-map'));
  public readonly fallbackAllowed = new SwitchHarness(
    this.page.getByTestId('timeslot-fallback-allowed')
  );
  public readonly save = new ButtonHarness(this.page.getByTestId('timeslot-save'));
}
