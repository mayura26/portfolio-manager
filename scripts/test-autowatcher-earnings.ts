import assert from "node:assert/strict";
import {
  earningsDay,
  isDayBeforeEarnings,
  isNewEarningsQuarter,
} from "../lib/earnings-dates";

// US listing dates differ from Sydney and UTC dates.
assert.equal(
  earningsDay(new Date("2026-11-16T01:00:00Z"), "America/New_York"),
  "2026-11-15",
);
assert.equal(
  isDayBeforeEarnings(
    new Date("2026-11-15T16:00:00Z"),
    new Date("2026-11-16T21:00:00Z"),
    "America/New_York",
  ),
  true,
);
assert.equal(
  isDayBeforeEarnings(
    new Date("2026-11-16T16:00:00Z"),
    new Date("2026-11-16T21:00:00Z"),
    "America/New_York",
  ),
  false,
);
assert.equal(
  isDayBeforeEarnings(
    new Date("2026-11-14T16:00:00Z"),
    new Date("2026-11-16T21:00:00Z"),
    "America/New_York",
  ),
  false,
);
// Calendar day arithmetic must work across DST and year boundaries.
assert.equal(
  isDayBeforeEarnings(
    new Date("2026-03-08T04:30:00Z"),
    new Date("2026-03-08T13:00:00Z"),
    "America/New_York",
  ),
  true,
);
assert.equal(
  isDayBeforeEarnings(
    new Date("2026-12-31T01:00:00Z"),
    new Date("2026-12-31T23:00:00Z"),
    "Australia/Sydney",
  ),
  true,
);
assert.equal(
  isDayBeforeEarnings(
    new Date("2026-11-14T23:00:00Z"),
    new Date("2026-11-15T23:00:00Z"),
    "Australia/Sydney",
  ),
  true,
);
console.log("AutoWatcher earnings calendar tests passed");
assert.equal(isNewEarningsQuarter(false, null, "2026-09-30"), false);
assert.equal(isNewEarningsQuarter(true, "2026-06-30", "2026-09-30"), true);
assert.equal(isNewEarningsQuarter(true, "2026-09-30", "2026-09-30"), false);
assert.equal(isNewEarningsQuarter(true, "2026-09-30", "2026-06-30"), false);
assert.equal(isNewEarningsQuarter(true, "2026-09-30", null), false);
assert.equal(isNewEarningsQuarter(true, null, "2026-09-30"), true);
console.log("AutoWatcher earnings publication tests passed");
