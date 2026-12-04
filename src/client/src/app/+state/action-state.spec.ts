import { HttpErrorResponse } from '@angular/common/http';

import {
  errorActionState,
  hasActionFailed,
  hasActionSucceeded,
  initialActionState,
  isActionBusy,
  isActionIdle,
  runningActionState,
  startingActionState,
  successActionState,
} from './action-state';

describe('action state', () => {
  it('tells busy from idle states', () => {
    expect([startingActionState, runningActionState].every(isActionBusy)).toBe(true);
    expect([initialActionState, successActionState].every(isActionIdle)).toBe(true);
  });

  it('tells success from failure', () => {
    expect(hasActionSucceeded(successActionState)).toBe(true);
    expect(hasActionFailed(errorActionState(new Error()))).toBe(true);
  });

  it('can ignore failures with certain status codes', () => {
    const notFound = errorActionState(new HttpErrorResponse({ status: 404 }));

    expect(hasActionFailed(notFound, [404])).toBe(false);
    expect(hasActionFailed(notFound, [500])).toBe(true);
  });
});
