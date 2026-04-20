-- Add the column with a default so existing rows get backfilled with ''.
ALTER TABLE "Todo" ADD COLUMN "imageUrl" TEXT NOT NULL DEFAULT '';

-- On Postgres/MySQL the default would be dropped here with:
-- ALTER TABLE "Todo" ALTER COLUMN "imageUrl" DROP DEFAULT;
-- SQLite has no ALTER COLUMN, so the default is dropped in the next migration
-- via table redefine.
