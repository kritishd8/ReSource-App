/*
  Warnings:

  - Made the column `delivery_charge` on table `WasteListing` required. This step will fail if there are existing NULL values in that column.
  - Made the column `delivery_distance_km` on table `WasteListing` required. This step will fail if there are existing NULL values in that column.

*/
UPDATE "WasteListing"
SET
  "delivery_charge" = 0,
  "delivery_distance_km" = 0
WHERE
  "delivery_charge" IS NULL
  OR "delivery_distance_km" IS NULL;

-- AlterTable
ALTER TABLE "WasteListing" ALTER COLUMN "delivery_charge" SET NOT NULL,
ALTER COLUMN "delivery_charge" SET DEFAULT 0,
ALTER COLUMN "delivery_distance_km" SET NOT NULL,
ALTER COLUMN "delivery_distance_km" SET DEFAULT 0;
