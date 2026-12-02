-- CreateTable
CREATE TABLE "order_bowls" (
    "id" SERIAL NOT NULL,
    "order_id" INTEGER NOT NULL,
    "bowl_number" INTEGER NOT NULL,
    "label" TEXT,
    "spice_level" "SpiceLevel" NOT NULL DEFAULT 'medium',
    "subtotal_price" DECIMAL(10,2) NOT NULL,

    CONSTRAINT "order_bowls_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "order_bowl_items" (
    "id" SERIAL NOT NULL,
    "bowl_id" INTEGER NOT NULL,
    "ingredient_id" TEXT NOT NULL,
    "quantity" INTEGER NOT NULL,
    "unit_price" DECIMAL(10,2) NOT NULL,

    CONSTRAINT "order_bowl_items_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "order_bowls_order_id_idx" ON "order_bowls"("order_id");

-- CreateIndex
CREATE UNIQUE INDEX "order_bowls_order_id_bowl_number_key" ON "order_bowls"("order_id", "bowl_number");

-- CreateIndex
CREATE INDEX "order_bowl_items_ingredient_id_idx" ON "order_bowl_items"("ingredient_id");

-- CreateIndex
CREATE UNIQUE INDEX "order_bowl_items_bowl_id_ingredient_id_key" ON "order_bowl_items"("bowl_id", "ingredient_id");

-- AddForeignKey
ALTER TABLE "order_bowls" ADD CONSTRAINT "order_bowls_order_id_fkey" FOREIGN KEY ("order_id") REFERENCES "orders"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "order_bowl_items" ADD CONSTRAINT "order_bowl_items_bowl_id_fkey" FOREIGN KEY ("bowl_id") REFERENCES "order_bowls"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "order_bowl_items" ADD CONSTRAINT "order_bowl_items_ingredient_id_fkey" FOREIGN KEY ("ingredient_id") REFERENCES "ingredients"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- Migrate existing single-bowl orders into Bowl #1 rows
INSERT INTO "order_bowls" ("order_id", "bowl_number", "spice_level", "subtotal_price")
SELECT "id", 1, "spice_level", "total_price"
FROM "orders";

-- Migrate existing order_items into order_bowl_items linked to Bowl #1
INSERT INTO "order_bowl_items" ("bowl_id", "ingredient_id", "quantity", "unit_price")
SELECT ob."id", oi."ingredient_id", oi."quantity", oi."unit_price"
FROM "order_items" oi
INNER JOIN "order_bowls" ob
  ON ob."order_id" = oi."order_id"
 AND ob."bowl_number" = 1;

-- DropForeignKey
ALTER TABLE "order_items" DROP CONSTRAINT "order_items_ingredient_id_fkey";

-- DropForeignKey
ALTER TABLE "order_items" DROP CONSTRAINT "order_items_order_id_fkey";

-- DropTable
DROP TABLE "order_items";

-- AlterTable
ALTER TABLE "orders" DROP COLUMN "spice_level";
