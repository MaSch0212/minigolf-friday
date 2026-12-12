import { areArraysEqual, distinct, distinctBy } from './array.utils';

describe('array utils', () => {
  it('areArraysEqual compares items in order', () => {
    expect(areArraysEqual([1, 2], [1, 2])).toBe(true);
    expect(areArraysEqual([1, 2], [2, 1])).toBe(false);
  });

  it('distinct removes duplicates', () => {
    expect(distinct([1, 2, 1, 3, 2])).toEqual([1, 2, 3]);
  });

  it('distinctBy keeps the first item per key', () => {
    const items = [
      { id: 1, name: 'a' },
      { id: 1, name: 'b' },
      { id: 2, name: 'c' },
    ];

    expect(distinctBy(items, x => x.id).map(x => x.name)).toEqual(['a', 'c']);
  });
});
