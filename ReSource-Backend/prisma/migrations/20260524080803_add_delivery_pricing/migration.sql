-- AlterTable
ALTER TABLE "Transaction" ADD COLUMN     "delivery_charge" DECIMAL(10,2),
ADD COLUMN     "total_amount" DECIMAL(10,2);

-- AlterTable
ALTER TABLE "WasteListing" ADD COLUMN     "delivery_charge" DECIMAL(10,2),
ADD COLUMN     "delivery_distance_km" DECIMAL(10,2);
