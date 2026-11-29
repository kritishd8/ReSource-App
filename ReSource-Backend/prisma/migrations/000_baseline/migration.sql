-- CreateEnum
CREATE TYPE "Role" AS ENUM ('user', 'recycler', 'moderator', 'admin');

-- CreateEnum
CREATE TYPE "ListingStatus" AS ENUM ('active', 'pending', 'completed');

-- CreateEnum
CREATE TYPE "PickupStatus" AS ENUM ('requested', 'searching', 'accepted', 'completed', 'cancelled');

-- CreateEnum
CREATE TYPE "DeliveryStatus" AS ENUM ('assigned', 'heading_to_pickup', 'picked_up', 'heading_to_recycler', 'delivered', 'cancelled');

-- CreateEnum
CREATE TYPE "PaymentStatus" AS ENUM ('pending', 'paid');

-- CreateEnum
CREATE TYPE "VehicleType" AS ENUM ('bike', 'cycle', 'scooter', 'van');

-- CreateTable
CREATE TABLE "User" (
    "user_id" SERIAL NOT NULL,
    "name" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "password_hash" TEXT NOT NULL,
    "phone" TEXT,
    "address" TEXT,
    "role" "Role" NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "profile_image" TEXT,
    "bio" TEXT,
    "email_verified" BOOLEAN NOT NULL DEFAULT false,
    "email_verification_token" TEXT,
    "email_verification_expiry" TIMESTAMP(3),
    "password_reset_token" TEXT,
    "password_reset_expiry" TIMESTAMP(3),
    "is_suspended" BOOLEAN NOT NULL DEFAULT false,
    "suspended_at" TIMESTAMP(3),
    "suspended_by" INTEGER,
    "suspension_reason" TEXT,

    CONSTRAINT "User_pkey" PRIMARY KEY ("user_id")
);

-- CreateTable
CREATE TABLE "Recycler" (
    "recycler_id" SERIAL NOT NULL,
    "user_id" INTEGER NOT NULL,
    "org_name" TEXT NOT NULL,
    "accepted_categories" TEXT,
    "established_date" TIMESTAMP(3) NOT NULL,
    "website" TEXT,
    "contact_email" TEXT NOT NULL,
    "contact_phone" TEXT,
    "verified_status" BOOLEAN NOT NULL DEFAULT false,
    "document_path" TEXT,

    CONSTRAINT "Recycler_pkey" PRIMARY KEY ("recycler_id")
);

-- CreateTable
CREATE TABLE "Driver" (
    "driver_id" SERIAL NOT NULL,
    "name" TEXT NOT NULL,
    "phone" TEXT NOT NULL,
    "password_hash" TEXT NOT NULL,
    "bio" TEXT,
    "photo" TEXT,
    "location" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'idle',
    "vehicle_type" "VehicleType" NOT NULL,
    "vehicle_name" TEXT,
    "vehicle_number" TEXT,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "created_by" INTEGER,
    "password_reset_token" TEXT,
    "password_reset_expiry" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Driver_pkey" PRIMARY KEY ("driver_id")
);

-- CreateTable
CREATE TABLE "WasteCategory" (
    "category_id" SERIAL NOT NULL,
    "category_name" TEXT NOT NULL,
    "description" TEXT,
    "unit" TEXT NOT NULL,

    CONSTRAINT "WasteCategory_pkey" PRIMARY KEY ("category_id")
);

-- CreateTable
CREATE TABLE "WasteListingImage" (
    "image_id" SERIAL NOT NULL,
    "listing_id" INTEGER NOT NULL,
    "image_url" VARCHAR(255) NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "WasteListingImage_pkey" PRIMARY KEY ("image_id")
);

-- CreateTable
CREATE TABLE "WasteListing" (
    "listing_id" SERIAL NOT NULL,
    "user_id" INTEGER NOT NULL,
    "category_id" INTEGER NOT NULL,
    "buyer_id" INTEGER,
    "title" TEXT NOT NULL,
    "description" TEXT,
    "quantity" DECIMAL(65,30) NOT NULL,
    "unit" TEXT NOT NULL,
    "price" DECIMAL(65,30),
    "pickup_location" TEXT NOT NULL,
    "pickup_times" TEXT NOT NULL,
    "status" "ListingStatus" NOT NULL DEFAULT 'active',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "WasteListing_pkey" PRIMARY KEY ("listing_id")
);

-- CreateTable
CREATE TABLE "PickupRequest" (
    "pickup_id" SERIAL NOT NULL,
    "listing_id" INTEGER NOT NULL,
    "recycler_id" INTEGER NOT NULL,
    "pickup_status" "PickupStatus" NOT NULL DEFAULT 'requested',
    "completion_time" TIMESTAMP(3),

    CONSTRAINT "PickupRequest_pkey" PRIMARY KEY ("pickup_id")
);

-- CreateTable
CREATE TABLE "Delivery" (
    "delivery_id" SERIAL NOT NULL,
    "pickup_id" INTEGER NOT NULL,
    "driver_id" INTEGER,
    "status" "DeliveryStatus" NOT NULL DEFAULT 'assigned',
    "picked_up_at" TIMESTAMP(3),
    "delivered_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Delivery_pkey" PRIMARY KEY ("delivery_id")
);

-- CreateTable
CREATE TABLE "Transaction" (
    "transaction_id" SERIAL NOT NULL,
    "pickup_id" INTEGER NOT NULL,
    "price" DECIMAL(65,30),
    "payment_status" "PaymentStatus" NOT NULL,
    "completed_at" TIMESTAMP(3),

    CONSTRAINT "Transaction_pkey" PRIMARY KEY ("transaction_id")
);

-- CreateTable
CREATE TABLE "ImpactRecord" (
    "impact_id" SERIAL NOT NULL,
    "transaction_id" INTEGER NOT NULL,
    "user_id" INTEGER NOT NULL,
    "recycler_id" INTEGER NOT NULL,
    "category_id" INTEGER NOT NULL,
    "weight" DECIMAL(65,30) NOT NULL,
    "carbon_offset" DECIMAL(65,30) NOT NULL,
    "record_date" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ImpactRecord_pkey" PRIMARY KEY ("impact_id")
);

-- CreateTable
CREATE TABLE "Notification" (
    "notification_id" SERIAL NOT NULL,
    "user_id" INTEGER NOT NULL,
    "title" TEXT NOT NULL,
    "message" TEXT NOT NULL,
    "read" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Notification_pkey" PRIMARY KEY ("notification_id")
);

-- CreateIndex
CREATE UNIQUE INDEX "User_email_key" ON "User"("email");

-- CreateIndex
CREATE UNIQUE INDEX "Recycler_user_id_key" ON "Recycler"("user_id");

-- CreateIndex
CREATE UNIQUE INDEX "Driver_phone_key" ON "Driver"("phone");

-- CreateIndex
CREATE UNIQUE INDEX "Delivery_pickup_id_key" ON "Delivery"("pickup_id");

-- CreateIndex
CREATE UNIQUE INDEX "Transaction_pickup_id_key" ON "Transaction"("pickup_id");

-- CreateIndex
CREATE UNIQUE INDEX "ImpactRecord_transaction_id_key" ON "ImpactRecord"("transaction_id");

-- AddForeignKey
ALTER TABLE "Recycler" ADD CONSTRAINT "Recycler_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "User"("user_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "WasteListingImage" ADD CONSTRAINT "WasteListingImage_listing_id_fkey" FOREIGN KEY ("listing_id") REFERENCES "WasteListing"("listing_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "WasteListing" ADD CONSTRAINT "WasteListing_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "User"("user_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "WasteListing" ADD CONSTRAINT "WasteListing_category_id_fkey" FOREIGN KEY ("category_id") REFERENCES "WasteCategory"("category_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PickupRequest" ADD CONSTRAINT "PickupRequest_listing_id_fkey" FOREIGN KEY ("listing_id") REFERENCES "WasteListing"("listing_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PickupRequest" ADD CONSTRAINT "PickupRequest_recycler_id_fkey" FOREIGN KEY ("recycler_id") REFERENCES "Recycler"("recycler_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Delivery" ADD CONSTRAINT "Delivery_pickup_id_fkey" FOREIGN KEY ("pickup_id") REFERENCES "PickupRequest"("pickup_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Delivery" ADD CONSTRAINT "Delivery_driver_id_fkey" FOREIGN KEY ("driver_id") REFERENCES "Driver"("driver_id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Transaction" ADD CONSTRAINT "Transaction_pickup_id_fkey" FOREIGN KEY ("pickup_id") REFERENCES "PickupRequest"("pickup_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ImpactRecord" ADD CONSTRAINT "ImpactRecord_transaction_id_fkey" FOREIGN KEY ("transaction_id") REFERENCES "Transaction"("transaction_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ImpactRecord" ADD CONSTRAINT "ImpactRecord_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "User"("user_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ImpactRecord" ADD CONSTRAINT "ImpactRecord_recycler_id_fkey" FOREIGN KEY ("recycler_id") REFERENCES "Recycler"("recycler_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ImpactRecord" ADD CONSTRAINT "ImpactRecord_category_id_fkey" FOREIGN KEY ("category_id") REFERENCES "WasteCategory"("category_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Notification" ADD CONSTRAINT "Notification_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "User"("user_id") ON DELETE RESTRICT ON UPDATE CASCADE;

