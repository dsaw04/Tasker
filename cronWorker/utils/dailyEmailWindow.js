const HOUR_MS = 60 * 60 * 1000;
const DAY_MS = 24 * HOUR_MS;

//How far the time zone is ahead of UTC at a moment, in milliseconds.
const getOffset = (timeZone, date) => {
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
      .formatToParts(date)
      .map(({ type, value }) => [type, Number(value)])
  );
  const { year, month, day, hour, minute, second } = parts;
  const local = Date.UTC(year, month - 1, day, hour, minute, second);
  return local - Math.floor(date.getTime() / 1000) * 1000;
};

/**
 * The last moment, up to now, that it was the given time in the time zone.
 * @param {String} time - Time of day, e.g. "08:00".
 */
const getLastSendTime = (time, timeZone, now) => {
  const [hours, minutes] = time.split(":").map(Number);
  // The local date and time, written as if it were UTC.
  const local = new Date(now.getTime() + getOffset(timeZone, now));

  const onDay = (daysAgo) => {
    const target = Date.UTC(
      local.getUTCFullYear(),
      local.getUTCMonth(),
      local.getUTCDate() - daysAgo,
      hours,
      minutes
    );
    // The offset can differ between now and then, if the clocks changed.
    const guess = target - getOffset(timeZone, new Date(target));
    return new Date(target - getOffset(timeZone, new Date(guess)));
  };

  const today = onDay(0);
  return today <= now ? today : onDay(1);
};

/**
 * Which tasks to put in the daily email of a user, if it is time to send it.
 *
 * Works however often the job runs. Every few minutes, users get their email
 * at the time they picked. Once a day, everyone still gets one email a day.
 * @returns {{ start: Date, end: Date } | null} - Null if no email is due.
 */
export const getDailyEmailWindow = (user, now) => {
  const { time = "08:00", timeZone } = user.settings?.dailyEmail ?? {};
  const sendTime = getLastSendTime(time, timeZone ?? "UTC", now);
  const handledAt = user.dailyEmailHandledAt ?? user.createdAt ?? new Date(0);
  if (sendTime <= handledAt) return null;

  // A run that is long after the send time leaves out what is already over.
  const start = new Date(Math.max(sendTime, now.getTime() - HOUR_MS));
  return { start, end: new Date(start.getTime() + DAY_MS) };
};
