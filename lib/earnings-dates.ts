/** Calendar days in the listing's timezone, including across DST changes. */
export function earningsDay(date: Date, timeZone: string): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(date);
}

export function isDayBeforeEarnings(
  now: Date,
  release: Date,
  timeZone: string,
): boolean {
  const today = earningsDay(now, timeZone);
  const tomorrow = new Date(`${today}T12:00:00Z`);
  tomorrow.setUTCDate(tomorrow.getUTCDate() + 1);
  return tomorrow.toISOString().slice(0, 10) === earningsDay(release, timeZone);
}

export function isNewEarningsQuarter(
  initialized: boolean,
  previous: string | null,
  quarter: string | null,
): boolean {
  return (
    initialized && quarter !== null && (previous === null || quarter > previous)
  );
}
