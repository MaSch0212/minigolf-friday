import {
  compareTimes,
  createTime,
  dateWithTime,
  getTimeDifference,
  getTimeFromDate,
  parseTime,
  roundToNextHour,
  timeToString,
  toDateOnlyString,
} from './date.utils';

describe('date utils', () => {
  it('createTime defaults seconds and milliseconds to zero', () => {
    expect(createTime(7, 5)).toEqual({ hour: 7, minute: 5, second: 0, milisecond: 0 });
  });

  it('parseTime reads what timeToString writes', () => {
    const text = timeToString(createTime(7, 5, 3, 9));

    expect(text).toBe('07:05:03.009');
    expect(parseTime(text)).toEqual(createTime(7, 5, 3, 9));
  });

  it('timeToString honors the precision', () => {
    expect(timeToString(createTime(18, 30, 15), 'minutes')).toBe('18:30');
    expect(timeToString(createTime(18, 30, 15), 'seconds')).toBe('18:30:15');
  });

  it('toDateOnlyString formats the local date', () => {
    expect(toDateOnlyString(new Date(2030, 0, 5, 23, 59))).toBe('2030-01-05');
  });

  it('dateWithTime replaces the time and getTimeFromDate reads it', () => {
    const date = dateWithTime(new Date(2030, 5, 14, 1, 2), createTime(18, 45));

    expect(date).toEqual(new Date(2030, 5, 14, 18, 45));
    expect(getTimeFromDate(date)).toEqual(createTime(18, 45));
  });

  it('compareTimes orders times', () => {
    const times = [createTime(19, 0), createTime(18, 30), createTime(18, 0)];

    expect(times.sort(compareTimes).map(x => timeToString(x, 'minutes'))).toEqual([
      '18:00',
      '18:30',
      '19:00',
    ]);
  });

  it('getTimeDifference returns milliseconds from the first to the second time', () => {
    expect(getTimeDifference(createTime(18, 0), createTime(18, 30))).toBe(30 * 60 * 1000);
  });

  it('roundToNextHour rounds up unless on the full hour', () => {
    expect(roundToNextHour(new Date(2030, 5, 14, 17, 20))).toEqual(new Date(2030, 5, 14, 18));
    expect(roundToNextHour(new Date(2030, 5, 14, 18, 0, 30))).toEqual(new Date(2030, 5, 14, 18));
  });
});
