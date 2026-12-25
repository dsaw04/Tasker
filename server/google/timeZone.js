//How far a time zone is ahead of UTC at some moment, in milliseconds.
const getOffset = (time, timeZone) => {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat("en-US", {
      timeZone,
      hourCycle: "h23",
      year: "numeric",
      month: "numeric",
      day: "numeric",
      hour: "numeric",
      minute: "numeric",
      second: "numeric",
    })
      .formatToParts(time)
      .map(({ type, value }) => [type, Number(value)])
  );
  const { year, month, day, hour, minute, second } = parts;
  const local = Date.UTC(year, month - 1, day, hour, minute, second);
  return local - Math.floor(time / 1000) * 1000;
};

/**
 * The moment a day begins in a time zone.
 * @param {String} day - E.g. "2026-12-25".
 */
export const getStartOfDay = (day, timeZone) => {
  const target = Date.parse(day);
  const guess = target - getOffset(target, timeZone);
  return new Date(target - getOffset(guess, timeZone));
};
