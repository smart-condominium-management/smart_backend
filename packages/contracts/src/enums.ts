export const Role = {
  RESIDENT: "RESIDENT",
  CONDO_ADMIN: "CONDO_ADMIN",
  GUARD: "GUARD",
  SUPER_ADMIN: "SUPER_ADMIN",
} as const;
export type Role = (typeof Role)[keyof typeof Role];

export const UserStatus = {
  PENDING_ACTIVATION: "PENDING_ACTIVATION",
  ACTIVE: "ACTIVE",
  SUSPENDED: "SUSPENDED",
} as const;
export type UserStatus = (typeof UserStatus)[keyof typeof UserStatus];

export const Language = {
  AM: "AM",
  OM: "OM",
  EN: "EN",
} as const;
export type Language = (typeof Language)[keyof typeof Language];

export const CondoStatus = {
  ACTIVE: "ACTIVE",
  SUSPENDED: "SUSPENDED",
} as const;
export type CondoStatus = (typeof CondoStatus)[keyof typeof CondoStatus];

export const ChargeType = {
  EQUB_CONTRIBUTION: "EQUB_CONTRIBUTION",
  IDDIR_DUE: "IDDIR_DUE",
  GUARD_FEE: "GUARD_FEE",
  SERVICE_CHARGE: "SERVICE_CHARGE",
  OTHER: "OTHER",
} as const;
export type ChargeType = (typeof ChargeType)[keyof typeof ChargeType];

export const ChargeStatus = {
  OPEN: "OPEN",
  PARTIAL: "PARTIAL",
  PAID: "PAID",
  WAIVED: "WAIVED",
} as const;
export type ChargeStatus = (typeof ChargeStatus)[keyof typeof ChargeStatus];

export const PaymentStatus = {
  PENDING: "PENDING",
  APPROVED: "APPROVED",
  REJECTED: "REJECTED",
} as const;
export type PaymentStatus = (typeof PaymentStatus)[keyof typeof PaymentStatus];

export const PaymentMethod = {
  CBE: "CBE",
  TELEBIRR: "TELEBIRR",
  CASH: "CASH",
  BANK_TRANSFER: "BANK_TRANSFER",
  OTHER: "OTHER",
} as const;
export type PaymentMethod = (typeof PaymentMethod)[keyof typeof PaymentMethod];

export const PaymentProvider = {
  MANUAL: "MANUAL",
  SIMULATOR: "SIMULATOR",
  SHAPA: "SHAPA",
} as const;
export type PaymentProvider = (typeof PaymentProvider)[keyof typeof PaymentProvider];

export const LedgerAccount = {
  TREASURY_CASH: "TREASURY_CASH",
  PLATFORM_CASH: "PLATFORM_CASH",
  RESIDENT_RECEIVABLE: "RESIDENT_RECEIVABLE",
  EQUB_PAYABLE: "EQUB_PAYABLE",
  IDDIR_PAYABLE: "IDDIR_PAYABLE",
  PROMOTION_REVENUE: "PROMOTION_REVENUE",
} as const;
export type LedgerAccount = (typeof LedgerAccount)[keyof typeof LedgerAccount];

export const AiStatus = {
  PENDING: "PENDING",
  OK: "OK",
  FALLBACK: "FALLBACK",
} as const;
export type AiStatus = (typeof AiStatus)[keyof typeof AiStatus];

export const DisbursementType = {
  EQUB_PAYOUT: "EQUB_PAYOUT",
  IDDIR_CLAIM: "IDDIR_CLAIM",
} as const;
export type DisbursementType = (typeof DisbursementType)[keyof typeof DisbursementType];

export const DisbursementStatus = {
  PENDING: "PENDING",
  PROCESSING: "PROCESSING",
  PAID: "PAID",
  FAILED: "FAILED",
} as const;
export type DisbursementStatus = (typeof DisbursementStatus)[keyof typeof DisbursementStatus];


export const AnnouncementType = {
  GENERAL: "GENERAL",
  SHOP_ALERT: "SHOP_ALERT",
  EMERGENCY: "EMERGENCY",
  EVENT: "EVENT",
  MOURNING: "MOURNING",
  CELEBRATION: "CELEBRATION",
} as const;
export type AnnouncementType = (typeof AnnouncementType)[keyof typeof AnnouncementType];
export const ReportCategory = {
  PLUMBING: "PLUMBING",
  ELECTRICAL: "ELECTRICAL",
  STRUCTURAL: "STRUCTURAL",
  ELEVATOR: "ELEVATOR",
  CLEANING: "CLEANING",
  SECURITY: "SECURITY",
  NOISE: "NOISE",
  OTHER: "OTHER",
} as const;
export type ReportCategory = (typeof ReportCategory)[keyof typeof ReportCategory];

export const ReportStatus = {
  REPORTED: "REPORTED",
  ASSIGNED: "ASSIGNED",
  IN_PROGRESS: "IN_PROGRESS",
  RESOLVED: "RESOLVED",
  CLOSED: "CLOSED",
} as const;
export type ReportStatus = (typeof ReportStatus)[keyof typeof ReportStatus];

export const ReportPriority = {
  LOW: "LOW",
  MEDIUM: "MEDIUM",
  HIGH: "HIGH",
  URGENT: "URGENT",
} as const;
export type ReportPriority = (typeof ReportPriority)[keyof typeof ReportPriority];

export const EqubStatus = {
  OPEN: "OPEN",
  ACTIVE: "ACTIVE",
  COMPLETED: "COMPLETED",
  CANCELLED: "CANCELLED",
} as const;
export type EqubStatus = (typeof EqubStatus)[keyof typeof EqubStatus];

export const EqubMemberStatus = {
  REQUESTED: "REQUESTED",
  APPROVED: "APPROVED",
  REJECTED: "REJECTED",
  LEFT: "LEFT",
  SUSPENDED: "SUSPENDED",
} as const;
export type EqubMemberStatus = (typeof EqubMemberStatus)[keyof typeof EqubMemberStatus];

export const IddirStatus = {
  ACTIVE: "ACTIVE",
  INACTIVE: "INACTIVE",
} as const;
export type IddirStatus = (typeof IddirStatus)[keyof typeof IddirStatus];

export const IddirMemberStatus = {
  REQUESTED: "REQUESTED",
  APPROVED: "APPROVED",
  REJECTED: "REJECTED",
  LEFT: "LEFT",
  SUSPENDED: "SUSPENDED",
} as const;
export type IddirMemberStatus = (typeof IddirMemberStatus)[keyof typeof IddirMemberStatus];

export const IddirClaimType = {
  FUNERAL: "FUNERAL",
  ILLNESS: "ILLNESS",
  EMERGENCY: "EMERGENCY",
  OTHER: "OTHER",
} as const;
export type IddirClaimType = (typeof IddirClaimType)[keyof typeof IddirClaimType];

export const IddirClaimStatus = {
  SUBMITTED: "SUBMITTED",
  UNDER_REVIEW: "UNDER_REVIEW",
  APPROVED: "APPROVED",
  REJECTED: "REJECTED",
  PAID: "PAID",
} as const;
export type IddirClaimStatus = (typeof IddirClaimStatus)[keyof typeof IddirClaimStatus];

export const RoomModel = {
  STUDIO: "STUDIO",
  ONE_BEDROOM: "ONE_BEDROOM",
  TWO_BEDROOM: "TWO_BEDROOM",
  THREE_BEDROOM: "THREE_BEDROOM",
} as const;
export type RoomModel = (typeof RoomModel)[keyof typeof RoomModel];

export const RoomListingStatus = {
  AVAILABLE: "AVAILABLE",
  RESERVED: "RESERVED",
  RENTED: "RENTED",
  WITHDRAWN: "WITHDRAWN",
} as const;
export type RoomListingStatus = (typeof RoomListingStatus)[keyof typeof RoomListingStatus];

export const LostFoundType = {
  LOST: "LOST",
  FOUND: "FOUND",
} as const;
export type LostFoundType = (typeof LostFoundType)[keyof typeof LostFoundType];

export const LostFoundCategory = {
  ELECTRONICS: "ELECTRONICS",
  DOCUMENTS: "DOCUMENTS",
  KEYS: "KEYS",
  CLOTHING: "CLOTHING",
  JEWELRY: "JEWELRY",
  OTHER: "OTHER",
} as const;
export type LostFoundCategory = (typeof LostFoundCategory)[keyof typeof LostFoundCategory];

export const LostFoundStatus = {
  OPEN: "OPEN",
  MATCHED: "MATCHED",
  CLAIMED: "CLAIMED",
  ARCHIVED: "ARCHIVED",
} as const;
export type LostFoundStatus = (typeof LostFoundStatus)[keyof typeof LostFoundStatus];

export const PromotionScope = {
  PLATFORM: "PLATFORM",
  CONDO: "CONDO",
} as const;
export type PromotionScope = (typeof PromotionScope)[keyof typeof PromotionScope];

export const PromotionCategory = {
  SHOP: "SHOP",
  FOOD: "FOOD",
  FASHION: "FASHION",
  ELECTRONICS: "ELECTRONICS",
  SERVICE: "SERVICE",
  PRODUCT: "PRODUCT",
  EVENT: "EVENT",
  OTHER: "OTHER",
} as const;
export type PromotionCategory = (typeof PromotionCategory)[keyof typeof PromotionCategory];

export const PromotionStatus = {
  PENDING_REVIEW: "PENDING_REVIEW",
  APPROVED: "APPROVED",
  REJECTED: "REJECTED",
  ACTIVE: "ACTIVE",
  EXPIRED: "EXPIRED",
  CANCELLED: "CANCELLED",
} as const;
export type PromotionStatus = (typeof PromotionStatus)[keyof typeof PromotionStatus];

export const PromotionPaymentStatus = {
  UNPAID: "UNPAID",
  PAID: "PAID",
  REFUNDED: "REFUNDED",
} as const;
export type PromotionPaymentStatus = (typeof PromotionPaymentStatus)[keyof typeof PromotionPaymentStatus];

export const NotificationType = {
  PAYMENT_CREATED: "PAYMENT_CREATED",
  PAYMENT_APPROVED: "PAYMENT_APPROVED",
  PAYMENT_REJECTED: "PAYMENT_REJECTED",
  ANNOUNCEMENT_PUBLISHED: "ANNOUNCEMENT_PUBLISHED",
  PROBLEM_CREATED: "PROBLEM_CREATED",
  PROBLEM_UPDATED: "PROBLEM_UPDATED",
  EQUB_JOIN_REQUESTED: "EQUB_JOIN_REQUESTED",
  EQUB_JOIN_DECIDED: "EQUB_JOIN_DECIDED",
  EQUB_ROUND_DRAWN: "EQUB_ROUND_DRAWN",
  IDDIR_JOIN_REQUESTED: "IDDIR_JOIN_REQUESTED",
  IDDIR_CLAIM_UPDATED: "IDDIR_CLAIM_UPDATED",
  LOST_FOUND_CREATED: "LOST_FOUND_CREATED",
  ROOM_LISTING_CREATED: "ROOM_LISTING_CREATED",
  PROMOTION_PUBLISHED: "PROMOTION_PUBLISHED",
  CHAT_REPLY: "CHAT_REPLY",
} as const;
export type NotificationType = (typeof NotificationType)[keyof typeof NotificationType];
