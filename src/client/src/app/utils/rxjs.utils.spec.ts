import { defer, of, throwError } from 'rxjs';

import { retryWithPolicy } from './rxjs.utils';

describe('rxjs utils', () => {
  afterEach(() => vi.useRealTimers());

  it('retryWithPolicy retries after the delay of the policy', () => {
    vi.useFakeTimers();
    let attempts = 0;
    const values: unknown[] = [];

    defer(() => (++attempts < 3 ? throwError(() => new Error('no')) : of('yes')))
      .pipe(retryWithPolicy({ nextRetryDelayInMilliseconds: () => 1000 }))
      .subscribe(x => values.push(x));
    vi.advanceTimersByTime(2000);

    expect(attempts).toBe(3);
    expect(values).toEqual(['yes']);
  });
});
