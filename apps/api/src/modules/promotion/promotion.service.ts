import { PrismaClient, PromotionStatus, PromotionPaymentStatus, Language } from "@prisma/client";
import { AppError } from "../../lib/AppError";
import { ErrorCode } from "@smart-condo/contracts";
import type { CreatePromotionBody, ReviewPromotionBody } from "@smart-condo/contracts";
import { getPagination, paginated } from "../../lib/pagination";
import type { Request } from "express";

const prisma = new PrismaClient();
const SYSTEM_PHONE = "+251000000000";

export async function createPromotion(body: CreatePromotionBody & { condoId?: string }, postedById: string) {
  // If called with an authenticated admin, they pass their own id.
  // If called anonymously (public), use SYSTEM user.
  let resolvedPostedById = postedById;
  if (!resolvedPostedById) {
    const sys = await prisma.user.findFirst({ where: { phoneNumber: SYSTEM_PHONE } });
    if (!sys) throw new AppError(ErrorCode.INTERNAL_ERROR, 500, "System user not found");
    resolvedPostedById = sys.id;
  }

  // Default scope = CONDO if condoId provided, else PLATFORM
  const scope = body.scope ?? (body.condoId ? "CONDO" : "PLATFORM");

  if (scope === "CONDO" && !body.condoId) {
    throw new AppError(ErrorCode.VALIDATION_ERROR, 400, "condoId is required for CONDO scope");
  }

  return prisma.promotion.create({
    data: {
      scope,
      condoId: scope === "CONDO" ? body.condoId : null,
      postedById: resolvedPostedById,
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

export async function listPublicPromotions(condoId?: string) {
  return prisma.promotion.findMany({
    where: {
      status: PromotionStatus.APPROVED,
      paymentStatus: PromotionPaymentStatus.PAID,
      expiresAt: { gt: new Date() },
      OR: [{ scope: "PLATFORM" }, { scope: "CONDO", condoId: condoId ?? undefined }],
    },
    orderBy: { publishedAt: "desc" },
  });
}

export async function listAdminPromotions(req: Request, condoId: string) {
  const p = getPagination(req);
  const where = { condoId };
  const [data, total] = await Promise.all([
    prisma.promotion.findMany({ where, orderBy: { createdAt: "desc" }, skip: p.skip, take: p.limit }),
    prisma.promotion.count({ where }),
  ]);
  return paginated(data, total, p);
}

export async function reviewPromotion(adminId: string, promotionId: string, body: ReviewPromotionBody) {
  const promotion = await prisma.promotion.findUnique({ where: { id: promotionId } });
  if (!promotion) throw new AppError(ErrorCode.NOT_FOUND, 404, "Promotion not found");
  if (promotion.status !== PromotionStatus.PENDING_REVIEW) throw new AppError(ErrorCode.INVALID_STATE, 409, "Promotion is not pending review");

  if (body.decision === "APPROVE") {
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

export async function listAllPromotions(req: Request, status?: PromotionStatus) {
  const p = getPagination(req);
  const where = status ? { status } : {};
  const [data, total] = await Promise.all([
    prisma.promotion.findMany({
      where,
      include: { postedBy: { select: { fullName: true } } },
      orderBy: { createdAt: "desc" },
      skip: p.skip,
      take: p.limit,
    }),
    prisma.promotion.count({ where }),
  ]);
  return paginated(data, total, p);
}