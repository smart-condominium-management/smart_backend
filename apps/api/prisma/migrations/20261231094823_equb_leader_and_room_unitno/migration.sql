-- AlterTable
ALTER TABLE "equbs" ADD COLUMN     "leaderId" TEXT;

-- AlterTable
ALTER TABLE "room_listings" ADD COLUMN     "unitNo" TEXT;

-- AddForeignKey
ALTER TABLE "equbs" ADD CONSTRAINT "equbs_leaderId_fkey" FOREIGN KEY ("leaderId") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
