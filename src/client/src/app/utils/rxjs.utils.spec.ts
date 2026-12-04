import { defer, of, throwError } from 'rxjs';

import { retryWithPolicy } from './rxjs.utils';

describe('rxjs utils', () => {
  afterEach(() => jest.useRealTimers());

  it('retryWithPolicy retries after the delay of the policy', () => {
    jest.useFakeTimers();
    let attempts = 0;
    const values: unknown[] = [];

    defer(() => (++attempts < 3 ? throwError(() => new Error('no')) : of('yes')))
      .pipe(retryWithPolicy({ nextRetryDelayInMilliseconds: () => 1000 }))
      .subscribe(x => values.push(x));
    jest.advanceTimersByTime(2000);

    expect(attempts).toBe(3);
    expect(values).toEqual(['yes']);
  });
});
