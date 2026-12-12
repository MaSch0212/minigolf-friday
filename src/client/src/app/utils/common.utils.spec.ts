import {
  deepClone,
  ifTruthy,
  isEmptyObject,
  isNullish,
  notNullish,
  removeUndefinedProperties,
  throwExp,
} from './common.utils';

describe('common utils', () => {
  it('notNullish and isNullish tell values from null and undefined', () => {
    expect([0, null, undefined, ''].filter(notNullish)).toEqual([0, '']);
    expect(isNullish(null)).toBe(true);
    expect(isNullish(0)).toBe(false);
  });

  it('removeUndefinedProperties keeps defined values including null', () => {
    expect(removeUndefinedProperties({ a: 1, b: undefined, c: null })).toStrictEqual({
      a: 1,
      c: null,
    });
  });

  it('isEmptyObject can ignore undefined properties', () => {
    expect(isEmptyObject({})).toBe(true);
    expect(isEmptyObject({ a: undefined })).toBe(false);
    expect(isEmptyObject({ a: undefined }, { ignoreUndefinedProperties: true })).toBe(true);
  });

  it('throwExp throws with the message', () => {
    expect(() => throwExp('boom')).toThrow('boom');
  });

  it('deepClone copies nested objects', () => {
    const source = { a: { b: 1 } };

    const clone = deepClone(source);

    expect(clone).toEqual(source);
    expect(clone.a).not.toBe(source.a);
  });

  it('ifTruthy maps truthy values and falls back otherwise', () => {
    expect(ifTruthy('a', x => x + 'b')).toBe('ab');
    expect(ifTruthy('', x => x + 'b', 'none')).toBe('none');
    expect(
      ifTruthy(
        0,
        x => x + 1,
        () => -1
      )
    ).toBe(-1);
    expect(ifTruthy(null, () => 'x')).toBeUndefined();
  });
});
