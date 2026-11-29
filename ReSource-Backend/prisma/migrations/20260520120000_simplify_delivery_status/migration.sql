-- Simplify delivery status: 3 active steps + cancelled
-- assigned -> heading_to_pickup, heading_to_recycler -> picked_up

UPDATE "Delivery" SET status = 'heading_to_pickup' WHERE status = 'assigned';
UPDATE "Delivery" SET status = 'picked_up' WHERE status = 'heading_to_recycler';

CREATE TYPE "DeliveryStatus_new" AS ENUM (
  'heading_to_pickup',
  'picked_up',
  'delivered',
  'cancelled'
);

ALTER TABLE "Delivery" ALTER COLUMN "status" DROP DEFAULT;

ALTER TABLE "Delivery"
  ALTER COLUMN "status" TYPE "DeliveryStatus_new"
  USING ("status"::text::"DeliveryStatus_new");

ALTER TABLE "Delivery"
  ALTER COLUMN "status" SET DEFAULT 'heading_to_pickup';

DROP TYPE "DeliveryStatus";

ALTER TYPE "DeliveryStatus_new" RENAME TO "DeliveryStatus";
