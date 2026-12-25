const COMMON_TIME_ZONES = [
  "Pacific/Auckland",
  "Australia/Sydney",
  "Asia/Singapore",
  "Europe/London",
  "America/New_York",
];

export const getDeviceTimeZone = () =>
  Intl.DateTimeFormat().resolvedOptions().timeZone;

/** E.g. `Auckland (GMT+13)`. */
const getLabel = (timeZone: string) => {
  const city = timeZone.split("/").at(-1)!.replaceAll("_", " ");
  const offset = new Intl.DateTimeFormat("en", {
    timeZone,
    timeZoneName: "shortOffset",
  })
    .formatToParts()
    .find(({ type }) => type === "timeZoneName")?.value;
  return `${city} (${offset === "GMT" ? "GMT+0" : offset})`;
};

/** A few common time zones, always including the device's own. */
export const getTimeZoneOptions = () =>
  [...new Set([getDeviceTimeZone(), ...COMMON_TIME_ZONES])].map((value) => ({
    value,
    label: getLabel(value),
  }));
