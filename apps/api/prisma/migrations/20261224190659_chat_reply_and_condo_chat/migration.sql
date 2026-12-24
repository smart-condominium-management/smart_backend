-- AlterEnum
ALTER TYPE "NotificationType" ADD VALUE 'CHAT_REPLY';

-- DropForeignKey
ALTER TABLE "chat_messages" DROP CONSTRAINT "chat_messages_receiverId_fkey";

-- AlterTable
ALTER TABLE "chat_messages" ADD COLUMN     "replyToId" TEXT,
ALTER COLUMN "receiverId" DROP NOT NULL;

-- CreateIndex
CREATE INDEX "chat_messages_condoId_createdAt_idx" ON "chat_messages"("condoId", "createdAt");

-- AddForeignKey
ALTER TABLE "chat_messages" ADD CONSTRAINT "chat_messages_receiverId_fkey" FOREIGN KEY ("receiverId") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "chat_messages" ADD CONSTRAINT "chat_messages_replyToId_fkey" FOREIGN KEY ("replyToId") REFERENCES "chat_messages"("id") ON DELETE SET NULL ON UPDATE CASCADE;
