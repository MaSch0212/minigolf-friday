/* eslint-disable no-console */
import { Logger } from './logger.service';
import { setLogLevelEnabled } from './storage';

describe('Logger', () => {
  beforeEach(() => localStorage.clear());
  afterEach(() => vi.restoreAllMocks());

  it('writes enabled levels only', () => {
    const info = vi.spyOn(console, 'info').mockImplementation(() => {});
    const debug = vi.spyOn(console, 'debug').mockImplementation(() => {});

    Logger.logInfo('Test', 'shown');
    Logger.logDebug('Test', 'hidden');

    expect(info).toHaveBeenCalledTimes(1);
    expect(debug).not.toHaveBeenCalled();

    setLogLevelEnabled('debug', true);
    Logger.logDebug('Test', 'shown');
    expect(debug).toHaveBeenCalledTimes(1);
  });
});
