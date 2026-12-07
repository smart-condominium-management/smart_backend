import { PrismaClient, PromotionStatus, PromotionPaymentStatus, Language } from "@prisma/client";
import { AppError } from "../../lib/AppError";
import { ErrorCode } from "@smart-condo/contracts";
import type { CreatePromotionBody, ReviewPromotionBody } from "@smart-condo/contracts";
import crypto from "crypto";

const prisma = new PrismaClient();

// We use the SYSTEM user for anonymous submissions
const SYSTEM_PHONE = "+251000000000";

export async function createPromotion(body: CreatePromotionBody) {
 const systemUser = await prisma.user.findFirst({ where: { phoneNumber: SYSTEM_PHONE, deletedAt: null } });
  if (!systemUser) throw new AppError(ErrorCode.INTERNAL_ERROR, 500, "System user not found");

  // Validate condoId if scope is CONDO
  if (body.scope === "CONDO" && !body.condoId) {
    throw new AppError(ErrorCode.VALIDATION_ERROR, 400, "condoId is required for CONDO scope");
  }

  return prisma.promotion.create({
    data: {
      scope: body.scope,
      condoId: body.scope === "CONDO" ? body.condoId : null,
      postedById: systemUser.id, // Anonymous submissions use SYSTEM
      businessName: body.businessName,
      contactPerson: body.contactPerson,
      contactPhone: body.contactPhone,
      email: body.email,
      websiteUrl: body.websiteUrl,
      category: body.category,
      originalLang: body.originalLang as Language,
      titleEn: body.title,
      descriptionEn: body.description,
      price: body.price,
      paymentStatus: PromotionPaymentStatus.UNPAID,
      status: PromotionStatus.PENDING_REVIEW,
      expiresAt: new Date(body.expiresAt),
    },
  });
}

// Public listing - only APPROVED + PAID + not expired
export async function listPublicPromotions(condoId?: string) {
  return prisma.promotion.findMany({
    where: {
      status: PromotionStatus.APPROVED,
      paymentStatus: PromotionPaymentStatus.PAID,
      expiresAt: { gt: new Date() },
      OR: [
        { scope: "PLATFORM" },
        { scope: "CONDO", condoId: condoId ?? undefined },
      ],
    },
    orderBy: { publishedAt: "desc" },
  });
}

// Super admin review
export async function reviewPromotion(
  adminId: string,
  promotionId: string,
  body: ReviewPromotionBody
) {
  const promotion = await prisma.promotion.findUnique({ where: { id: promotionId } });
  if (!promotion) throw new AppError(ErrorCode.NOT_FOUND, 404, "Promotion not found");
  if (promotion.status !== PromotionStatus.PENDING_REVIEW) {
    throw new AppError(ErrorCode.INVALID_STATE, 409, "Promotion is not pending review");
  }

  if (body.decision === "APPROVE") {
    // For prototype, auto-mark as PAID (business would pay outside the app)
    return prisma.promotion.update({
      where: { id: promotionId },
      data: {
        status: PromotionStatus.APPROVED,
        paymentStatus: PromotionPaymentStatus.PAID,
        reviewedById: adminId,
        reviewedAt: new Date(),
        publishedAt: new Date(),
      },
    });
  } else {
    return prisma.promotion.update({
      where: { id: promotionId },
      data: {
        status: PromotionStatus.REJECTED,
        reviewedById: adminId,
        reviewedAt: new Date(),
        rejectionReason: body.rejectionReason,
      },
    });
  }
}

// Super admin list all promotions
export async function listAllPromotions(status?: PromotionStatus) {
  return prisma.promotion.findMany({
    where: { ...(status ? { status } : {}) },
    include: { postedBy: { select: { fullName: true } } },
    orderBy: { createdAt: "desc" },
  });
}