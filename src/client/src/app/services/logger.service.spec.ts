/* eslint-disable no-console */
import { Logger } from './logger.service';
import { setLogLevelEnabled } from './storage';

describe('Logger', () => {
  beforeEach(() => localStorage.clear());
  afterEach(() => jest.restoreAllMocks());

  it('writes enabled levels only', () => {
    const info = jest.spyOn(console, 'info').mockImplementation(() => {});
    const debug = jest.spyOn(console, 'debug').mockImplementation(() => {});

    Logger.logInfo('Test', 'shown');
    Logger.logDebug('Test', 'hidden');

    expect(info).toHaveBeenCalledTimes(1);
    expect(debug).not.toHaveBeenCalled();

    setLogLevelEnabled('debug', true);
    Logger.logDebug('Test', 'shown');
    expect(debug).toHaveBeenCalledTimes(1);
  });
});
