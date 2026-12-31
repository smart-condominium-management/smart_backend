import { PrismaClient, PromotionStatus, PromotionPaymentStatus, Language } from "@prisma/client";
import { AppError } from "../../lib/AppError";
import { ErrorCode } from "@smart-condo/contracts";
import type { CreatePromotionBody, ReviewPromotionBody } from "@smart-condo/contracts";
import { getPagination, paginated } from "../../lib/pagination";
import type { Request } from "express";

const prisma = new PrismaClient();
const SYSTEM_PHONE = "+251000000000";

// ---------------------------------------------------------------- create (public or admin)

export async function createPromotion(body: CreatePromotionBody & { condoId?: string }, postedById: string) {
  let resolvedPostedById = postedById;
  if (!resolvedPostedById) {
    const sys = await prisma.user.findFirst({ where: { phoneNumber: SYSTEM_PHONE } });
    if (!sys) throw new AppError(ErrorCode.INTERNAL_ERROR, 500, "System user not found");
    resolvedPostedById = sys.id;
  }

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

// ---------------------------------------------------------------- public projection

function formatPublicPromotion(p: any, requestedLang: "AM" | "OM" | "EN" = "EN") {
  const pick = (base: string) => {
    const suffix = requestedLang === "AM" ? "Am" : requestedLang === "OM" ? "Om" : "En";
    return p[`${base}${suffix}`] ?? p[`${base}En`] ?? p[`${base}Am`] ?? p[`${base}Om`] ?? null;
  };

  return {
    id: p.id,
    scope: p.scope,
    condoId: p.condoId,
    businessName: p.businessName,
    websiteUrl: p.websiteUrl,
    category: p.category,
    title: pick("title"),
    description: pick("description"),
    imageUrl: p.imageUrl,
    additionalImages: p.additionalImages ?? [],
    publishedAt: p.publishedAt?.toISOString() ?? null,
    expiresAt: p.expiresAt?.toISOString() ?? null,
    views: p.views,
    clicks: p.clicks,
  };
}

export async function listPublicPromotions(condoId?: string, lang: "AM" | "OM" | "EN" = "EN") {
  const promos = await prisma.promotion.findMany({
    where: {
      status: PromotionStatus.APPROVED,
      paymentStatus: PromotionPaymentStatus.PAID,
      expiresAt: { gt: new Date() },
      OR: [{ scope: "PLATFORM" }, { scope: "CONDO", condoId: condoId ?? undefined }],
    },
    orderBy: { publishedAt: "desc" },
  });

  return promos.map((p) => formatPublicPromotion(p, lang));
}

// ---------------------------------------------------------------- admin list (own condo)

export async function listAdminPromotions(req: Request, condoId: string) {
  const p = getPagination(req);
  const where = { condoId };
  const [data, total] = await Promise.all([
    prisma.promotion.findMany({ where, orderBy: { createdAt: "desc" }, skip: p.skip, take: p.limit }),
    prisma.promotion.count({ where }),
  ]);
  return paginated(data, total, p);
}

// ---------------------------------------------------------------- review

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