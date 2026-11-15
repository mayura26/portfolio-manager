ALTER TABLE "Instrument" ADD COLUMN "autoWatcherEarningsQuarter" TEXT;
ALTER TABLE "Instrument" ADD COLUMN "autoWatcherEarningsInitialized" BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE "Notification" ADD COLUMN "dedupKey" TEXT;
CREATE UNIQUE INDEX "Notification_dedupKey_key" ON "Notification"("dedupKey");
