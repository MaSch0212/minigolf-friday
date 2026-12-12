import { Directive, inject } from '@angular/core';
import { JigSelect } from '@awdlab/jig/select';

/**
 * Makes the clear button of a surrounding `jig-input-field` empty the select. jig's select does
 * not implement clearing, so without this the button does nothing.
 */
@Directive({ selector: 'jig-select[appClearable]' })
export class ClearableSelectDirective {
  constructor() {
    const select = inject(JigSelect);
    select.clearValue = () => {
      if (!select.disabled() && !select.readonly()) select.value.set(null);
      return true;
    };
  }
}
