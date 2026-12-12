import { hasTouchScreen } from './user-agent.utils';

describe('user agent utils', () => {
  it('hasTouchScreen is false for a desktop user agent', () => {
    expect(hasTouchScreen).toBe(false);
  });
});
