import { SignalrRetryPolicy } from './signalr-retry-policy';

describe('SignalrRetryPolicy', () => {
  it('backs off up to 30 seconds and keeps retrying', () => {
    const onRetry = jest.fn();
    const policy = new SignalrRetryPolicy(onRetry);

    const delays = [0, 1, 2, 3, 4, 5, 6, 7, 20].map(previousRetryCount =>
      policy.nextRetryDelayInMilliseconds({
        previousRetryCount,
        elapsedMilliseconds: 0,
        retryReason: new Error('lost'),
      })
    );

    expect(delays).toEqual([0, 2000, 5000, 10000, 15000, 20000, 30000, 30000, 30000]);
    expect(onRetry).toHaveBeenCalledTimes(9);
  });
});
