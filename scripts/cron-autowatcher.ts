/**
 * AutoWatcher — fires P&L milestone notifications and AI daily summaries for
 * all instruments with autoWatcherEnabled = true that have open positions.
 * Earnings reminders and reports cover every enabled instrument, including
 * stocks without open positions. Run daily, including weekends, for reminders;
 * run more frequently for timely detection of newly published results.
 * Run via:
 *   npm run cron:autowatcher
 */
import "dotenv/config";
import { runAutoWatcher } from "@/lib/autowatcher";
import { recordCronRun } from "@/lib/cron-runs";
import { db } from "@/lib/db";

async function run() {
  const result = await runAutoWatcher();
  return { ok: true, ...result };
}

recordCronRun({
  job: "autowatcher",
  command: "npm run cron:autowatcher",
  run,
  warnings: (r) => r.failures.length,
  summary: (r) => ({
    processed: r.processed,
    pnlFired: r.pnlFired,
    dailyFired: r.dailyFired,
    dailyDeferred: r.dailyDeferred,
    earningsReminders: r.earningsReminders,
    earningsReports: r.earningsReports,
    skipped: r.skipped,
    failures: r.failures.length,
  }),
})
  .then((recorded) => {
    const { result } = recorded;
    console.log(JSON.stringify({ runId: recorded.runId, ...result }, null, 2));
    process.exit(0);
  })
  .catch((err) => {
    console.error("[cron-autowatcher] fatal", err);
    process.exit(1);
  })
  .finally(() => {
    void db.$disconnect();
  });
