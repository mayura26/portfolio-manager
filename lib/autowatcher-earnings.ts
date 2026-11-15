import OpenAI from "openai";
import { db } from "@/lib/db";
import {
  earningsDay,
  isDayBeforeEarnings,
  isNewEarningsQuarter,
} from "@/lib/earnings-dates";
import { createNotification } from "@/lib/notifications";
import { fetchEarningsSnapshot } from "@/lib/yahoo";

type EarningsInstrument = {
  id: string;
  symbol: string;
  name: string;
  yahooSymbol: string;
  autoWatcherEarningsInitialized: boolean;
  autoWatcherEarningsQuarter: string | null;
};

export async function checkAutoWatcherEarnings(
  inst: EarningsInstrument,
  now = new Date(),
) {
  const data = await fetchEarningsSnapshot(inst.yahooSymbol);
  const timeZone = data.quoteType?.timeZoneFullName;
  const dates =
    data.calendarEvents?.earnings?.earningsDate ??
    data.earnings?.earningsChart.earningsDate ??
    [];
  const url = `/stocks/${encodeURIComponent(inst.yahooSymbol)}`;
  let reminders = 0;
  let reports = 0;

  // A range represents an uncertain release date. Remind before its first day.
  const release = [...dates].sort((a, b) => a.getTime() - b.getTime())[0];
  if (release && timeZone && isDayBeforeEarnings(now, release, timeZone)) {
    const date = earningsDay(release, timeZone);
    const estimated =
      dates.length > 1 || data.calendarEvents?.earnings?.isEarningsDateEstimate;
    const notification = await createNotification({
      type: "AUTO_WATCHER",
      dedupKey: `earnings-reminder:${inst.id}:${date}`,
      title: `${inst.symbol}: earnings tomorrow`,
      message: `${inst.name} ${estimated ? "is expected to report" : "reports"} earnings on ${date} (${timeZone}). An earnings report will follow when published results are available.`,
      metadata: {
        kind: "earnings-reminder",
        instrumentId: inst.id,
        symbol: inst.symbol,
        earningsDate: date,
        estimated: Boolean(estimated),
      },
      url,
    });
    reminders = notification ? 1 : 0;
  }

  // EPS actual confirms publication. Quarter-end dates alone do not indicate release.
  const latest = [...(data.earningsHistory?.history ?? [])]
    .filter(
      (row) =>
        row.quarter && row.epsActual != null && Number.isFinite(row.epsActual),
    )
    .sort(
      (a, b) => (b.quarter?.getTime() ?? 0) - (a.quarter?.getTime() ?? 0),
    )[0];
  const quarter = latest?.quarter?.toISOString().slice(0, 10) ?? null;

  // Establish a baseline on enrollment rather than alerting for old results.
  if (!data.earningsHistory) return { reminders, reports };
  if (!inst.autoWatcherEarningsInitialized) {
    await db.instrument.update({
      where: { id: inst.id },
      data: {
        autoWatcherEarningsInitialized: true,
        autoWatcherEarningsQuarter: quarter,
      },
    });
  } else if (
    quarter &&
    latest &&
    isNewEarningsQuarter(
      inst.autoWatcherEarningsInitialized,
      inst.autoWatcherEarningsQuarter,
      quarter,
    )
  ) {
    const dedupKey = `earnings-report:${inst.id}:${quarter}`;
    const existing = await db.notification.findUnique({ where: { dedupKey } });
    if (!existing) {
      const client = new OpenAI();
      const response = await client.chat.completions.create({
        model: "gpt-4.1-mini",
        messages: [
          {
            role: "system",
            content:
              "Write a plain-English earnings report in 4 short paragraphs: published results, performance against EPS expectations, revenue/profit trends where supplied, and investor implications and missing information. Use only the supplied data. State that the quarter date is a fiscal period, not a release date. Do not invent guidance, release timing, price reaction, or explanations. Label unavailable information clearly. No markdown. No em dashes.",
          },
          {
            role: "user",
            content: JSON.stringify({
              symbol: inst.symbol,
              name: inst.name,
              fiscalQuarterEnd: quarter,
              results: latest,
              financials: data.earnings?.financialsChart,
              currency: data.earnings?.financialCurrency,
            }),
          },
        ],
      });
      const report = response.choices[0]?.message?.content?.trim();
      if (!report)
        throw new Error("Earnings report generation returned no content");
      const notification = await createNotification({
        type: "AUTO_WATCHER",
        dedupKey,
        title: `${inst.symbol}: earnings report`,
        message: report,
        pushMessage: `Published earnings for ${inst.symbol} have been analysed. Open notifications to read the full report.`,
        metadata: {
          kind: "earnings-report",
          instrumentId: inst.id,
          symbol: inst.symbol,
          fiscalQuarterEnd: quarter,
          results: JSON.parse(JSON.stringify(latest)),
          generatedAt: now.toISOString(),
        },
        url: "/notifications",
      });
      reports = notification ? 1 : 0;
    }
    await db.instrument.update({
      where: { id: inst.id },
      data: { autoWatcherEarningsQuarter: quarter },
    });
  }
  return { reminders, reports };
}
