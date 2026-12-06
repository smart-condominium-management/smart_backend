-- CreateEnum
CREATE TYPE "Role" AS ENUM ('RESIDENT', 'CONDO_ADMIN', 'GUARD', 'SUPER_ADMIN');

-- CreateEnum
CREATE TYPE "UserStatus" AS ENUM ('PENDING_ACTIVATION', 'ACTIVE', 'SUSPENDED');

-- CreateEnum
CREATE TYPE "Language" AS ENUM ('AM', 'OM', 'EN');

-- CreateEnum
CREATE TYPE "CondoStatus" AS ENUM ('ACTIVE', 'SUSPENDED');

-- CreateEnum
CREATE TYPE "AnnouncementType" AS ENUM ('GENERAL', 'SHOP_ALERT', 'EMERGENCY', 'EVENT', 'MOURNING', 'CELEBRATION');

-- CreateEnum
CREATE TYPE "AiStatus" AS ENUM ('PENDING', 'OK', 'FALLBACK');

-- CreateEnum
CREATE TYPE "RoomModel" AS ENUM ('STUDIO', 'ONE_BEDROOM', 'TWO_BEDROOM', 'THREE_BEDROOM');

-- CreateEnum
CREATE TYPE "RoomListingStatus" AS ENUM ('AVAILABLE', 'RESERVED', 'RENTED', 'WITHDRAWN');

-- CreateEnum
CREATE TYPE "EqubStatus" AS ENUM ('OPEN', 'ACTIVE', 'COMPLETED', 'CANCELLED');

-- CreateEnum
CREATE TYPE "EqubMemberStatus" AS ENUM ('REQUESTED', 'APPROVED', 'REJECTED', 'LEFT', 'SUSPENDED');

-- CreateEnum
CREATE TYPE "EqubRoundStatus" AS ENUM ('SCHEDULED', 'COLLECTING', 'DRAWN', 'PAID_OUT', 'CANCELLED');

-- CreateEnum
CREATE TYPE "IddirStatus" AS ENUM ('ACTIVE', 'INACTIVE');

-- CreateEnum
CREATE TYPE "IddirMemberStatus" AS ENUM ('REQUESTED', 'APPROVED', 'REJECTED', 'LEFT', 'SUSPENDED');

-- CreateEnum
CREATE TYPE "IddirClaimType" AS ENUM ('FUNERAL', 'ILLNESS', 'EMERGENCY', 'OTHER');

-- CreateEnum
CREATE TYPE "IddirClaimStatus" AS ENUM ('SUBMITTED', 'UNDER_REVIEW', 'APPROVED', 'REJECTED', 'PAID');

-- CreateEnum
CREATE TYPE "ChargeType" AS ENUM ('EQUB_CONTRIBUTION', 'IDDIR_DUE', 'GUARD_FEE', 'SERVICE_CHARGE', 'OTHER');

-- CreateEnum
CREATE TYPE "ChargeScope" AS ENUM ('ALL_ACTIVE', 'BLOCK');

-- CreateEnum
CREATE TYPE "ChargeStatus" AS ENUM ('OPEN', 'PARTIAL', 'PAID', 'WAIVED');

-- CreateEnum
CREATE TYPE "PaymentStatus" AS ENUM ('PENDING', 'APPROVED', 'REJECTED', 'REVERSED');

-- CreateEnum
CREATE TYPE "PaymentMethod" AS ENUM ('CBE', 'TELEBIRR', 'CASH', 'BANK_TRANSFER', 'OTHER');

-- CreateEnum
CREATE TYPE "PaymentProvider" AS ENUM ('MANUAL', 'SIMULATOR', 'SHAPA');

-- CreateEnum
CREATE TYPE "LedgerAccount" AS ENUM ('TREASURY_CASH', 'PLATFORM_CASH', 'RESIDENT_RECEIVABLE', 'EQUB_PAYABLE', 'IDDIR_PAYABLE', 'PROMOTION_REVENUE');

-- CreateEnum
CREATE TYPE "DisbursementType" AS ENUM ('EQUB_PAYOUT', 'IDDIR_CLAIM');

-- CreateEnum
CREATE TYPE "DisbursementStatus" AS ENUM ('PENDING', 'PROCESSING', 'PAID', 'FAILED');

-- CreateEnum
CREATE TYPE "ReportCategory" AS ENUM ('PLUMBING', 'ELECTRICAL', 'STRUCTURAL', 'ELEVATOR', 'CLEANING', 'SECURITY', 'NOISE', 'OTHER');

-- CreateEnum
CREATE TYPE "ReportStatus" AS ENUM ('REPORTED', 'ASSIGNED', 'IN_PROGRESS', 'RESOLVED', 'CLOSED');

-- CreateEnum
CREATE TYPE "ReportPriority" AS ENUM ('LOW', 'MEDIUM', 'HIGH', 'URGENT');

-- CreateEnum
CREATE TYPE "LostFoundType" AS ENUM ('LOST', 'FOUND');

-- CreateEnum
CREATE TYPE "LostFoundCategory" AS ENUM ('ELECTRONICS', 'DOCUMENTS', 'KEYS', 'CLOTHING', 'JEWELRY', 'OTHER');

-- CreateEnum
CREATE TYPE "LostFoundStatus" AS ENUM ('OPEN', 'MATCHED', 'CLAIMED', 'ARCHIVED');

-- CreateEnum
CREATE TYPE "ChatType" AS ENUM ('TEXT', 'PHOTO');

-- CreateEnum
CREATE TYPE "PromotionScope" AS ENUM ('PLATFORM', 'CONDO');

-- CreateEnum
CREATE TYPE "PromotionCategory" AS ENUM ('SHOP', 'FOOD', 'FASHION', 'ELECTRONICS', 'SERVICE', 'PRODUCT', 'EVENT', 'OTHER');

-- CreateEnum
CREATE TYPE "PromotionStatus" AS ENUM ('PENDING_REVIEW', 'APPROVED', 'REJECTED', 'ACTIVE', 'EXPIRED', 'CANCELLED');

-- CreateEnum
CREATE TYPE "PromotionPaymentStatus" AS ENUM ('UNPAID', 'PAID', 'REFUNDED');

-- CreateEnum
CREATE TYPE "NotificationType" AS ENUM ('PAYMENT_CREATED', 'PAYMENT_APPROVED', 'PAYMENT_REJECTED', 'ANNOUNCEMENT_PUBLISHED', 'PROBLEM_CREATED', 'PROBLEM_UPDATED', 'EQUB_JOIN_REQUESTED', 'EQUB_JOIN_DECIDED', 'EQUB_ROUND_DRAWN', 'IDDIR_JOIN_REQUESTED', 'IDDIR_CLAIM_UPDATED', 'LOST_FOUND_CREATED', 'ROOM_LISTING_CREATED', 'PROMOTION_PUBLISHED');

-- CreateTable
CREATE TABLE "condos" (
    "id" TEXT NOT NULL,
    "code" VARCHAR(50) NOT NULL,
    "name" TEXT NOT NULL,
    "city" TEXT NOT NULL DEFAULT 'Addis Ababa',
    "subCity" TEXT,
    "woreda" TEXT,
    "kebele" TEXT,
    "address" TEXT NOT NULL,
    "gpsCoordinates" JSONB,
    "status" "CondoStatus" NOT NULL DEFAULT 'ACTIVE',
    "treasuryBankName" TEXT,
    "treasuryAccountNumber" TEXT,
    "treasuryAccountName" TEXT,
    "createdById" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "deletedAt" TIMESTAMP(3),

    CONSTRAINT "condos_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "users" (
    "id" TEXT NOT NULL,
    "fullName" TEXT NOT NULL,
    "phoneNumber" TEXT NOT NULL,
    "email" TEXT,
    "passwordHash" TEXT NOT NULL,
    "mustChangePassword" BOOLEAN NOT NULL DEFAULT true,
    "roles" "Role"[] DEFAULT ARRAY['RESIDENT']::"Role"[],
    "status" "UserStatus" NOT NULL DEFAULT 'PENDING_ACTIVATION',
    "preferredLanguage" "Language" NOT NULL DEFAULT 'AM',
    "condoId" TEXT,
    "unitId" TEXT,
    "faydaIdHash" TEXT,
    "faydaIdEncrypted" TEXT,
    "frontIdUrl" TEXT,
    "backIdUrl" TEXT,
    "verifiedAt" TIMESTAMP(3),
    "verifiedById" TEXT,
    "profilePhoto" TEXT,
    "createdById" TEXT,
    "lastLoginAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "deletedAt" TIMESTAMP(3),

    CONSTRAINT "users_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "refresh_tokens" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "tokenHash" TEXT NOT NULL,
    "deviceInfo" TEXT,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "revokedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "refresh_tokens_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "blocks" (
    "id" TEXT NOT NULL,
    "condoId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "floors" INTEGER,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "blocks_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "units" (
    "id" TEXT NOT NULL,
    "condoId" TEXT NOT NULL,
    "blockId" TEXT NOT NULL,
    "floorNo" INTEGER NOT NULL,
    "unitNo" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "units_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "charges" (
    "id" TEXT NOT NULL,
    "condoId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "type" "ChargeType" NOT NULL,
    "period" TEXT,
    "dueDate" TIMESTAMP(3),
    "amount" DECIMAL(15,2) NOT NULL,
    "paidAmount" DECIMAL(15,2) NOT NULL DEFAULT 0,
    "status" "ChargeStatus" NOT NULL DEFAULT 'OPEN',
    "equbRoundId" TEXT,
    "iddirId" TEXT,
    "batchId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "charges_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "charge_batches" (
    "id" TEXT NOT NULL,
    "condoId" TEXT NOT NULL,
    "createdById" TEXT NOT NULL,
    "type" "ChargeType" NOT NULL,
    "period" TEXT,
    "amount" DECIMAL(15,2) NOT NULL,
    "dueDate" TIMESTAMP(3),
    "scope" "ChargeScope" NOT NULL,
    "blockId" TEXT,
    "chargeCount" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "charge_batches_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "payments" (
    "id" TEXT NOT NULL,
    "condoId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "amount" DECIMAL(15,2) NOT NULL,
    "method" "PaymentMethod" NOT NULL,
    "provider" "PaymentProvider" NOT NULL DEFAULT 'MANUAL',
    "referenceNumber" VARCHAR(40) NOT NULL,
    "status" "PaymentStatus" NOT NULL DEFAULT 'PENDING',
    "idempotencyKey" TEXT,
    "approvedById" TEXT,
    "approvedAt" TIMESTAMP(3),
    "rejectionReason" TEXT,
    "reversedAt" TIMESTAMP(3),
    "reversalReason" TEXT,
    "adminNote" TEXT,
    "receiptUrl" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "payments_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "payment_allocations" (
    "id" TEXT NOT NULL,
    "paymentId" TEXT NOT NULL,
    "chargeId" TEXT NOT NULL,
    "amount" DECIMAL(15,2) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "payment_allocations_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ledger_entries" (
    "id" TEXT NOT NULL,
    "condoId" TEXT NOT NULL,
    "journalId" TEXT NOT NULL,
    "account" "LedgerAccount" NOT NULL,
    "debit" DECIMAL(15,2) NOT NULL DEFAULT 0,
    "credit" DECIMAL(15,2) NOT NULL DEFAULT 0,
    "memo" TEXT,
    "paymentId" TEXT,
    "disbursementId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ledger_entries_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "disbursements" (
    "id" TEXT NOT NULL,
    "condoId" TEXT NOT NULL,
    "type" "DisbursementType" NOT NULL,
    "recipientId" TEXT NOT NULL,
    "requestedById" TEXT NOT NULL,
    "amount" DECIMAL(15,2) NOT NULL,
    "status" "DisbursementStatus" NOT NULL DEFAULT 'PENDING',
    "provider" "PaymentProvider" NOT NULL DEFAULT 'SIMULATOR',
    "reference" TEXT NOT NULL,
    "providerRef" TEXT,
    "paidAt" TIMESTAMP(3),
    "equbRoundId" TEXT,
    "iddirClaimId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "disbursements_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "equbs" (
    "id" TEXT NOT NULL,
    "condoId" TEXT NOT NULL,
    "createdById" TEXT NOT NULL,
    "nameAm" TEXT,
    "nameOm" TEXT,
    "nameEn" TEXT NOT NULL,
    "description" TEXT,
    "originalLang" "Language" NOT NULL DEFAULT 'AM',
    "contributionAmount" DECIMAL(15,2) NOT NULL,
    "cycleDays" INTEGER NOT NULL,
    "maxMembers" INTEGER NOT NULL,
    "minMembers" INTEGER NOT NULL DEFAULT 2,
    "startDate" TIMESTAMP(3),
    "status" "EqubStatus" NOT NULL DEFAULT 'OPEN',
    "currentRound" INTEGER NOT NULL DEFAULT 0,
    "nextRunAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "deletedAt" TIMESTAMP(3),

    CONSTRAINT "equbs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "equb_members" (
    "id" TEXT NOT NULL,
    "condoId" TEXT NOT NULL,
    "equbId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "status" "EqubMemberStatus" NOT NULL DEFAULT 'REQUESTED',
    "requestedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "decidedAt" TIMESTAMP(3),
    "decidedById" TEXT,
    "joinedAt" TIMESTAMP(3),
    "leftAt" TIMESTAMP(3),
    "wonRound" INTEGER,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "equb_members_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "equb_rounds" (
    "id" TEXT NOT NULL,
    "equbId" TEXT NOT NULL,
    "roundNo" INTEGER NOT NULL,
    "dueDate" TIMESTAMP(3) NOT NULL,
    "status" "EqubRoundStatus" NOT NULL DEFAULT 'SCHEDULED',
    "condoId" TEXT NOT NULL,
    "drawSeedHash" TEXT,
    "drawSeed" TEXT,
    "candidateIds" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "candidateCount" INTEGER,
    "drawnAt" TIMESTAMP(3),
    "winnerId" TEXT,
    "payoutAmount" DECIMAL(15,2),
    "paidOutAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "equb_rounds_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "iddirs" (
    "id" TEXT NOT NULL,
    "condoId" TEXT NOT NULL,
    "createdById" TEXT NOT NULL,
    "leaderId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "monthlyContribution" DECIMAL(15,2) NOT NULL,
    "status" "IddirStatus" NOT NULL DEFAULT 'ACTIVE',
    "startedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "deletedAt" TIMESTAMP(3),

    CONSTRAINT "iddirs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "iddir_members" (
    "id" TEXT NOT NULL,
    "condoId" TEXT NOT NULL,
    "iddirId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "status" "IddirMemberStatus" NOT NULL DEFAULT 'REQUESTED',
    "requestedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "decidedAt" TIMESTAMP(3),
    "decidedById" TEXT,
    "joinedAt" TIMESTAMP(3),
    "leftAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "iddir_members_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "iddir_claims" (
    "id" TEXT NOT NULL,
    "condoId" TEXT NOT NULL,
    "iddirId" TEXT NOT NULL,
    "claimantId" TEXT NOT NULL,
    "type" "IddirClaimType" NOT NULL,
    "reason" TEXT NOT NULL,
    "description" TEXT,
    "documentUrl" TEXT,
    "amountRequested" DECIMAL(15,2) NOT NULL,
    "amountApproved" DECIMAL(15,2),
    "status" "IddirClaimStatus" NOT NULL DEFAULT 'SUBMITTED',
    "decidedById" TEXT,
    "decidedAt" TIMESTAMP(3),
    "adminNote" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "iddir_claims_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "announcements" (
    "id" TEXT NOT NULL,
    "condoId" TEXT NOT NULL,
    "authorId" TEXT NOT NULL,
    "type" "AnnouncementType" NOT NULL DEFAULT 'GENERAL',
    "isPinned" BOOLEAN NOT NULL DEFAULT false,
    "originalLang" "Language" NOT NULL,
    "titleAm" TEXT,
    "titleOm" TEXT,
    "titleEn" TEXT,
    "bodyAm" TEXT,
    "bodyOm" TEXT,
    "bodyEn" TEXT,
    "summaryAm" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "summaryOm" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "summaryEn" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "aiStatus" "AiStatus" NOT NULL DEFAULT 'PENDING',
    "imageUrl" TEXT,
    "expiresAt" TIMESTAMP(3),
    "publishedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "deletedAt" TIMESTAMP(3),

    CONSTRAINT "announcements_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "announcement_reads" (
    "id" TEXT NOT NULL,
    "announcementId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "readAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "announcement_reads_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "reports" (
    "id" TEXT NOT NULL,
    "condoId" TEXT NOT NULL,
    "reporterId" TEXT NOT NULL,
    "unitId" TEXT,
    "title" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "photoUrl" TEXT,
    "originalLang" "Language" NOT NULL DEFAULT 'AM',
    "category" "ReportCategory" NOT NULL DEFAULT 'OTHER',
    "priority" "ReportPriority" NOT NULL DEFAULT 'MEDIUM',
    "status" "ReportStatus" NOT NULL DEFAULT 'REPORTED',
    "assignedToId" TEXT,
    "resolutionNotes" TEXT,
    "resolvedAt" TIMESTAMP(3),
    "aiStatus" "AiStatus" NOT NULL DEFAULT 'PENDING',
    "aiCategory" "ReportCategory",
    "aiPriority" "ReportPriority",
    "aiConfidence" DOUBLE PRECISION,
    "aiReason" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "deletedAt" TIMESTAMP(3),

    CONSTRAINT "reports_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "report_responses" (
    "id" TEXT NOT NULL,
    "condoId" TEXT NOT NULL,
    "reportId" TEXT NOT NULL,
    "authorId" TEXT NOT NULL,
    "message" TEXT NOT NULL,
    "isAdminResponse" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "report_responses_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "lost_and_found" (
    "id" TEXT NOT NULL,
    "condoId" TEXT NOT NULL,
    "type" "LostFoundType" NOT NULL,
    "reporterId" TEXT NOT NULL,
    "category" "LostFoundCategory" NOT NULL DEFAULT 'OTHER',
    "originalLang" "Language" NOT NULL,
    "titleAm" TEXT,
    "titleOm" TEXT,
    "titleEn" TEXT,
    "descriptionAm" TEXT,
    "descriptionOm" TEXT,
    "descriptionEn" TEXT,
    "photoUrl" TEXT,
    "location" TEXT,
    "dateLostFound" TIMESTAMP(3) NOT NULL,
    "status" "LostFoundStatus" NOT NULL DEFAULT 'OPEN',
    "claimedById" TEXT,
    "claimVerified" BOOLEAN NOT NULL DEFAULT false,
    "verifiedById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "deletedAt" TIMESTAMP(3),

    CONSTRAINT "lost_and_found_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "chat_messages" (
    "id" TEXT NOT NULL,
    "condoId" TEXT NOT NULL,
    "lostFoundId" TEXT,
    "senderId" TEXT NOT NULL,
    "receiverId" TEXT NOT NULL,
    "type" "ChatType" NOT NULL DEFAULT 'TEXT',
    "content" TEXT NOT NULL,
    "readAt" TIMESTAMP(3),
    "deletedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "chat_messages_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "room_listings" (
    "id" TEXT NOT NULL,
    "condoId" TEXT NOT NULL,
    "posterId" TEXT NOT NULL,
    "model" "RoomModel" NOT NULL,
    "price" DECIMAL(15,2) NOT NULL,
    "originalLang" "Language" NOT NULL,
    "titleAm" TEXT,
    "titleOm" TEXT,
    "titleEn" TEXT,
    "descriptionAm" TEXT,
    "descriptionOm" TEXT,
    "descriptionEn" TEXT,
    "blockName" TEXT,
    "floorNo" INTEGER,
    "photos" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "contactPhone" TEXT NOT NULL,
    "status" "RoomListingStatus" NOT NULL DEFAULT 'AVAILABLE',
    "expiresAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "deletedAt" TIMESTAMP(3),

    CONSTRAINT "room_listings_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "promotions" (
    "id" TEXT NOT NULL,
    "scope" "PromotionScope" NOT NULL DEFAULT 'PLATFORM',
    "condoId" TEXT,
    "postedById" TEXT NOT NULL,
    "businessName" TEXT NOT NULL,
    "contactPerson" TEXT,
    "contactPhone" TEXT NOT NULL,
    "email" TEXT,
    "websiteUrl" TEXT,
    "category" "PromotionCategory" NOT NULL DEFAULT 'OTHER',
    "originalLang" "Language" NOT NULL,
    "titleAm" TEXT,
    "titleOm" TEXT,
    "titleEn" TEXT,
    "descriptionAm" TEXT,
    "descriptionOm" TEXT,
    "descriptionEn" TEXT,
    "imageUrl" TEXT,
    "additionalImages" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "price" DECIMAL(15,2) NOT NULL,
    "currency" VARCHAR(3) NOT NULL DEFAULT 'ETB',
    "paymentStatus" "PromotionPaymentStatus" NOT NULL DEFAULT 'UNPAID',
    "paymentReference" TEXT,
    "status" "PromotionStatus" NOT NULL DEFAULT 'PENDING_REVIEW',
    "reviewedById" TEXT,
    "reviewedAt" TIMESTAMP(3),
    "rejectionReason" TEXT,
    "publishedAt" TIMESTAMP(3),
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "views" INTEGER NOT NULL DEFAULT 0,
    "clicks" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "deletedAt" TIMESTAMP(3),

    CONSTRAINT "promotions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "notifications" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "condoId" TEXT,
    "type" "NotificationType" NOT NULL,
    "payload" JSONB NOT NULL,
    "readAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "notifications_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "audit_logs" (
    "id" TEXT NOT NULL,
    "condoId" TEXT,
    "actorId" TEXT,
    "action" TEXT NOT NULL,
    "entityType" TEXT NOT NULL,
    "entityId" TEXT NOT NULL,
    "metadata" JSONB,
    "ipAddress" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "audit_logs_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "condos_code_key" ON "condos"("code");

-- CreateIndex
CREATE INDEX "condos_status_idx" ON "condos"("status");

-- CreateIndex
CREATE INDEX "condos_deletedAt_idx" ON "condos"("deletedAt");

-- CreateIndex
CREATE UNIQUE INDEX "users_faydaIdHash_key" ON "users"("faydaIdHash");

-- CreateIndex
CREATE INDEX "users_condoId_idx" ON "users"("condoId");

-- CreateIndex
CREATE INDEX "users_status_idx" ON "users"("status");

-- CreateIndex
CREATE INDEX "users_deletedAt_idx" ON "users"("deletedAt");

-- CreateIndex
CREATE UNIQUE INDEX "refresh_tokens_tokenHash_key" ON "refresh_tokens"("tokenHash");

-- CreateIndex
CREATE INDEX "refresh_tokens_userId_idx" ON "refresh_tokens"("userId");

-- CreateIndex
CREATE INDEX "refresh_tokens_expiresAt_idx" ON "refresh_tokens"("expiresAt");

-- CreateIndex
CREATE INDEX "blocks_condoId_idx" ON "blocks"("condoId");

-- CreateIndex
CREATE UNIQUE INDEX "blocks_condoId_name_key" ON "blocks"("condoId", "name");

-- CreateIndex
CREATE INDEX "units_condoId_idx" ON "units"("condoId");

-- CreateIndex
CREATE UNIQUE INDEX "units_blockId_unitNo_key" ON "units"("blockId", "unitNo");

-- CreateIndex
CREATE INDEX "charges_condoId_idx" ON "charges"("condoId");

-- CreateIndex
CREATE INDEX "charges_condoId_status_idx" ON "charges"("condoId", "status");

-- CreateIndex
CREATE INDEX "charges_userId_status_idx" ON "charges"("userId", "status");

-- CreateIndex
CREATE UNIQUE INDEX "charges_equbRoundId_userId_key" ON "charges"("equbRoundId", "userId");

-- CreateIndex
CREATE UNIQUE INDEX "charges_userId_type_period_key" ON "charges"("userId", "type", "period");

-- CreateIndex
CREATE INDEX "charge_batches_condoId_createdAt_idx" ON "charge_batches"("condoId", "createdAt");

-- CreateIndex
CREATE INDEX "payments_condoId_status_idx" ON "payments"("condoId", "status");

-- CreateIndex
CREATE INDEX "payments_condoId_createdAt_idx" ON "payments"("condoId", "createdAt");

-- CreateIndex
CREATE INDEX "payments_userId_idx" ON "payments"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "payments_condoId_referenceNumber_key" ON "payments"("condoId", "referenceNumber");

-- CreateIndex
CREATE UNIQUE INDEX "payments_userId_idempotencyKey_key" ON "payments"("userId", "idempotencyKey");

-- CreateIndex
CREATE INDEX "payment_allocations_chargeId_idx" ON "payment_allocations"("chargeId");

-- CreateIndex
CREATE UNIQUE INDEX "payment_allocations_paymentId_chargeId_key" ON "payment_allocations"("paymentId", "chargeId");

-- CreateIndex
CREATE INDEX "ledger_entries_condoId_journalId_idx" ON "ledger_entries"("condoId", "journalId");

-- CreateIndex
CREATE INDEX "ledger_entries_account_idx" ON "ledger_entries"("account");

-- CreateIndex
CREATE UNIQUE INDEX "disbursements_reference_key" ON "disbursements"("reference");

-- CreateIndex
CREATE UNIQUE INDEX "disbursements_equbRoundId_key" ON "disbursements"("equbRoundId");

-- CreateIndex
CREATE UNIQUE INDEX "disbursements_iddirClaimId_key" ON "disbursements"("iddirClaimId");

-- CreateIndex
CREATE INDEX "disbursements_condoId_status_idx" ON "disbursements"("condoId", "status");

-- CreateIndex
CREATE INDEX "equbs_condoId_status_idx" ON "equbs"("condoId", "status");

-- CreateIndex
CREATE INDEX "equbs_nextRunAt_idx" ON "equbs"("nextRunAt");

-- CreateIndex
CREATE INDEX "equb_members_equbId_status_idx" ON "equb_members"("equbId", "status");

-- CreateIndex
CREATE INDEX "equb_members_userId_idx" ON "equb_members"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "equb_members_equbId_userId_key" ON "equb_members"("equbId", "userId");

-- CreateIndex
CREATE INDEX "equb_rounds_equbId_status_idx" ON "equb_rounds"("equbId", "status");

-- CreateIndex
CREATE UNIQUE INDEX "equb_rounds_equbId_roundNo_key" ON "equb_rounds"("equbId", "roundNo");

-- CreateIndex
CREATE INDEX "iddirs_condoId_status_idx" ON "iddirs"("condoId", "status");

-- CreateIndex
CREATE INDEX "iddir_members_iddirId_status_idx" ON "iddir_members"("iddirId", "status");

-- CreateIndex
CREATE INDEX "iddir_members_userId_idx" ON "iddir_members"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "iddir_members_iddirId_userId_key" ON "iddir_members"("iddirId", "userId");

-- CreateIndex
CREATE INDEX "iddir_claims_iddirId_status_idx" ON "iddir_claims"("iddirId", "status");

-- CreateIndex
CREATE INDEX "iddir_claims_claimantId_idx" ON "iddir_claims"("claimantId");

-- CreateIndex
CREATE INDEX "announcements_condoId_publishedAt_idx" ON "announcements"("condoId", "publishedAt");

-- CreateIndex
CREATE INDEX "announcements_condoId_isPinned_publishedAt_idx" ON "announcements"("condoId", "isPinned", "publishedAt");

-- CreateIndex
CREATE INDEX "announcements_type_idx" ON "announcements"("type");

-- CreateIndex
CREATE INDEX "announcement_reads_userId_idx" ON "announcement_reads"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "announcement_reads_announcementId_userId_key" ON "announcement_reads"("announcementId", "userId");

-- CreateIndex
CREATE INDEX "reports_condoId_status_idx" ON "reports"("condoId", "status");

-- CreateIndex
CREATE INDEX "reports_reporterId_idx" ON "reports"("reporterId");

-- CreateIndex
CREATE INDEX "reports_assignedToId_idx" ON "reports"("assignedToId");

-- CreateIndex
CREATE INDEX "report_responses_reportId_idx" ON "report_responses"("reportId");

-- CreateIndex
CREATE INDEX "lost_and_found_condoId_status_idx" ON "lost_and_found"("condoId", "status");

-- CreateIndex
CREATE INDEX "lost_and_found_reporterId_idx" ON "lost_and_found"("reporterId");

-- CreateIndex
CREATE INDEX "chat_messages_condoId_idx" ON "chat_messages"("condoId");

-- CreateIndex
CREATE INDEX "chat_messages_lostFoundId_createdAt_idx" ON "chat_messages"("lostFoundId", "createdAt");

-- CreateIndex
CREATE INDEX "chat_messages_receiverId_readAt_idx" ON "chat_messages"("receiverId", "readAt");

-- CreateIndex
CREATE INDEX "room_listings_condoId_status_idx" ON "room_listings"("condoId", "status");

-- CreateIndex
CREATE INDEX "promotions_status_expiresAt_idx" ON "promotions"("status", "expiresAt");

-- CreateIndex
CREATE INDEX "promotions_scope_condoId_idx" ON "promotions"("scope", "condoId");

-- CreateIndex
CREATE INDEX "notifications_userId_readAt_idx" ON "notifications"("userId", "readAt");

-- CreateIndex
CREATE INDEX "notifications_userId_createdAt_idx" ON "notifications"("userId", "createdAt");

-- CreateIndex
CREATE INDEX "audit_logs_condoId_createdAt_idx" ON "audit_logs"("condoId", "createdAt");

-- CreateIndex
CREATE INDEX "audit_logs_entityType_entityId_idx" ON "audit_logs"("entityType", "entityId");

-- AddForeignKey
ALTER TABLE "condos" ADD CONSTRAINT "condos_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "users" ADD CONSTRAINT "users_condoId_fkey" FOREIGN KEY ("condoId") REFERENCES "condos"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "users" ADD CONSTRAINT "users_unitId_fkey" FOREIGN KEY ("unitId") REFERENCES "units"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "users" ADD CONSTRAINT "users_verifiedById_fkey" FOREIGN KEY ("verifiedById") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "users" ADD CONSTRAINT "users_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "refresh_tokens" ADD CONSTRAINT "refresh_tokens_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "blocks" ADD CONSTRAINT "blocks_condoId_fkey" FOREIGN KEY ("condoId") REFERENCES "condos"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "units" ADD CONSTRAINT "units_condoId_fkey" FOREIGN KEY ("condoId") REFERENCES "condos"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "units" ADD CONSTRAINT "units_blockId_fkey" FOREIGN KEY ("blockId") REFERENCES "blocks"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "charges" ADD CONSTRAINT "charges_condoId_fkey" FOREIGN KEY ("condoId") REFERENCES "condos"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "charges" ADD CONSTRAINT "charges_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "charges" ADD CONSTRAINT "charges_equbRoundId_fkey" FOREIGN KEY ("equbRoundId") REFERENCES "equb_rounds"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "charges" ADD CONSTRAINT "charges_iddirId_fkey" FOREIGN KEY ("iddirId") REFERENCES "iddirs"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "charges" ADD CONSTRAINT "charges_batchId_fkey" FOREIGN KEY ("batchId") REFERENCES "charge_batches"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "charge_batches" ADD CONSTRAINT "charge_batches_condoId_fkey" FOREIGN KEY ("condoId") REFERENCES "condos"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "charge_batches" ADD CONSTRAINT "charge_batches_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "charge_batches" ADD CONSTRAINT "charge_batches_blockId_fkey" FOREIGN KEY ("blockId") REFERENCES "blocks"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "payments" ADD CONSTRAINT "payments_condoId_fkey" FOREIGN KEY ("condoId") REFERENCES "condos"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "payments" ADD CONSTRAINT "payments_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "payments" ADD CONSTRAINT "payments_approvedById_fkey" FOREIGN KEY ("approvedById") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "payment_allocations" ADD CONSTRAINT "payment_allocations_paymentId_fkey" FOREIGN KEY ("paymentId") REFERENCES "payments"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "payment_allocations" ADD CONSTRAINT "payment_allocations_chargeId_fkey" FOREIGN KEY ("chargeId") REFERENCES "charges"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ledger_entries" ADD CONSTRAINT "ledger_entries_condoId_fkey" FOREIGN KEY ("condoId") REFERENCES "condos"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ledger_entries" ADD CONSTRAINT "ledger_entries_paymentId_fkey" FOREIGN KEY ("paymentId") REFERENCES "payments"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ledger_entries" ADD CONSTRAINT "ledger_entries_disbursementId_fkey" FOREIGN KEY ("disbursementId") REFERENCES "disbursements"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "disbursements" ADD CONSTRAINT "disbursements_condoId_fkey" FOREIGN KEY ("condoId") REFERENCES "condos"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "disbursements" ADD CONSTRAINT "disbursements_recipientId_fkey" FOREIGN KEY ("recipientId") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "disbursements" ADD CONSTRAINT "disbursements_requestedById_fkey" FOREIGN KEY ("requestedById") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "disbursements" ADD CONSTRAINT "disbursements_equbRoundId_fkey" FOREIGN KEY ("equbRoundId") REFERENCES "equb_rounds"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "disbursements" ADD CONSTRAINT "disbursements_iddirClaimId_fkey" FOREIGN KEY ("iddirClaimId") REFERENCES "iddir_claims"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "equbs" ADD CONSTRAINT "equbs_condoId_fkey" FOREIGN KEY ("condoId") REFERENCES "condos"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "equbs" ADD CONSTRAINT "equbs_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "equb_members" ADD CONSTRAINT "equb_members_condoId_fkey" FOREIGN KEY ("condoId") REFERENCES "condos"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "equb_members" ADD CONSTRAINT "equb_members_equbId_fkey" FOREIGN KEY ("equbId") REFERENCES "equbs"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "equb_members" ADD CONSTRAINT "equb_members_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "equb_members" ADD CONSTRAINT "equb_members_decidedById_fkey" FOREIGN KEY ("decidedById") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "equb_rounds" ADD CONSTRAINT "equb_rounds_equbId_fkey" FOREIGN KEY ("equbId") REFERENCES "equbs"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "equb_rounds" ADD CONSTRAINT "equb_rounds_condoId_fkey" FOREIGN KEY ("condoId") REFERENCES "condos"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "equb_rounds" ADD CONSTRAINT "equb_rounds_winnerId_fkey" FOREIGN KEY ("winnerId") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "iddirs" ADD CONSTRAINT "iddirs_condoId_fkey" FOREIGN KEY ("condoId") REFERENCES "condos"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "iddirs" ADD CONSTRAINT "iddirs_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "iddirs" ADD CONSTRAINT "iddirs_leaderId_fkey" FOREIGN KEY ("leaderId") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "iddir_members" ADD CONSTRAINT "iddir_members_condoId_fkey" FOREIGN KEY ("condoId") REFERENCES "condos"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "iddir_members" ADD CONSTRAINT "iddir_members_iddirId_fkey" FOREIGN KEY ("iddirId") REFERENCES "iddirs"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "iddir_members" ADD CONSTRAINT "iddir_members_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "iddir_members" ADD CONSTRAINT "iddir_members_decidedById_fkey" FOREIGN KEY ("decidedById") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "iddir_claims" ADD CONSTRAINT "iddir_claims_condoId_fkey" FOREIGN KEY ("condoId") REFERENCES "condos"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "iddir_claims" ADD CONSTRAINT "iddir_claims_iddirId_fkey" FOREIGN KEY ("iddirId") REFERENCES "iddirs"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "iddir_claims" ADD CONSTRAINT "iddir_claims_claimantId_fkey" FOREIGN KEY ("claimantId") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "iddir_claims" ADD CONSTRAINT "iddir_claims_decidedById_fkey" FOREIGN KEY ("decidedById") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "announcements" ADD CONSTRAINT "announcements_condoId_fkey" FOREIGN KEY ("condoId") REFERENCES "condos"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "announcements" ADD CONSTRAINT "announcements_authorId_fkey" FOREIGN KEY ("authorId") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "announcement_reads" ADD CONSTRAINT "announcement_reads_announcementId_fkey" FOREIGN KEY ("announcementId") REFERENCES "announcements"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "announcement_reads" ADD CONSTRAINT "announcement_reads_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "reports" ADD CONSTRAINT "reports_condoId_fkey" FOREIGN KEY ("condoId") REFERENCES "condos"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "reports" ADD CONSTRAINT "reports_reporterId_fkey" FOREIGN KEY ("reporterId") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "reports" ADD CONSTRAINT "reports_unitId_fkey" FOREIGN KEY ("unitId") REFERENCES "units"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "reports" ADD CONSTRAINT "reports_assignedToId_fkey" FOREIGN KEY ("assignedToId") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "report_responses" ADD CONSTRAINT "report_responses_condoId_fkey" FOREIGN KEY ("condoId") REFERENCES "condos"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "report_responses" ADD CONSTRAINT "report_responses_reportId_fkey" FOREIGN KEY ("reportId") REFERENCES "reports"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "report_responses" ADD CONSTRAINT "report_responses_authorId_fkey" FOREIGN KEY ("authorId") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "lost_and_found" ADD CONSTRAINT "lost_and_found_condoId_fkey" FOREIGN KEY ("condoId") REFERENCES "condos"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "lost_and_found" ADD CONSTRAINT "lost_and_found_reporterId_fkey" FOREIGN KEY ("reporterId") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "lost_and_found" ADD CONSTRAINT "lost_and_found_claimedById_fkey" FOREIGN KEY ("claimedById") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "lost_and_found" ADD CONSTRAINT "lost_and_found_verifiedById_fkey" FOREIGN KEY ("verifiedById") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "chat_messages" ADD CONSTRAINT "chat_messages_condoId_fkey" FOREIGN KEY ("condoId") REFERENCES "condos"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "chat_messages" ADD CONSTRAINT "chat_messages_lostFoundId_fkey" FOREIGN KEY ("lostFoundId") REFERENCES "lost_and_found"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "chat_messages" ADD CONSTRAINT "chat_messages_senderId_fkey" FOREIGN KEY ("senderId") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "chat_messages" ADD CONSTRAINT "chat_messages_receiverId_fkey" FOREIGN KEY ("receiverId") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "room_listings" ADD CONSTRAINT "room_listings_condoId_fkey" FOREIGN KEY ("condoId") REFERENCES "condos"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "room_listings" ADD CONSTRAINT "room_listings_posterId_fkey" FOREIGN KEY ("posterId") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "promotions" ADD CONSTRAINT "promotions_condoId_fkey" FOREIGN KEY ("condoId") REFERENCES "condos"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "promotions" ADD CONSTRAINT "promotions_postedById_fkey" FOREIGN KEY ("postedById") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "promotions" ADD CONSTRAINT "promotions_reviewedById_fkey" FOREIGN KEY ("reviewedById") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "notifications" ADD CONSTRAINT "notifications_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "notifications" ADD CONSTRAINT "notifications_condoId_fkey" FOREIGN KEY ("condoId") REFERENCES "condos"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "audit_logs" ADD CONSTRAINT "audit_logs_condoId_fkey" FOREIGN KEY ("condoId") REFERENCES "condos"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "audit_logs" ADD CONSTRAINT "audit_logs_actorId_fkey" FOREIGN KEY ("actorId") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
