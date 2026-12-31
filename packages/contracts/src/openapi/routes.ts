import { OpenAPIRegistry } from "@asteasolutions/zod-to-openapi";
import { z } from "zod";

// Import all schemas we've built
import {
  RegisterBodySchema,
  LoginBodySchema,
  RefreshBodySchema,
  LoginResponseSchema,
  RegisterResponseSchema,
  AuthUserSchema,
} from "../schemas/auth.schema";
import {
  BalanceResponseSchema,
  CreatePaymentBodySchema,
  PaymentResponseSchema,
  ApprovePaymentResponseSchema,
  RejectPaymentBodySchema,
} from "../schemas/payment.schema";
import {
  CreateAnnouncementBodySchema,
  AnnouncementResponseSchema,
} from "../schemas/announcement.schema";
import {
  CreateReportBodySchema,
  ReportResponseSchema,
  UpdateReportStatusBodySchema,
} from "../schemas/report.schema";
import {
  CreateCondoBodySchema,
  CreateBlockBodySchema,
  CreateUnitBodySchema,
} from "../schemas/condo.schema";
import {
  CreateEqubBodySchema,
  EqubResponseSchema,
  DrawWinnerResponseSchema,
} from "../schemas/equb.schema";
import {
  CreateIddirBodySchema,
  CreateClaimBodySchema,
  ApproveClaimBodySchema,
} from "../schemas/iddir.schema";
import {
  CreateRoomBodySchema,
  UpdateRoomStatusBodySchema,
} from "../schemas/room.schema";
import {
  CreateLostFoundBodySchema,
  UpdateLostFoundStatusBodySchema,
} from "../schemas/lostfound.schema";
import {
  CreatePromotionBodySchema,
  ReviewPromotionBodySchema,
} from "../schemas/promotion.schema";

const errorSchema = z.object({
  error: z.object({
    code: z.string(),
    message: z.string(),
    details: z.array(z.object({ field: z.string(), issue: z.string() })).optional(),
  }),
});

const paginationQuery = z.object({
  page: z.coerce.number().int().min(1).optional().openapi({ example: 1, description: "Page number (default: 1)" }),
  limit: z.coerce.number().int().min(1).max(50).optional().openapi({ example: 20, description: "Items per page (max: 50, default: 20)" }),
});

export function registerAllPaths(registry: OpenAPIRegistry) {
  // ---------------------------------------------------------------- AUTH
  registry.registerPath({
    method: "post",
    path: "/api/v1/auth/register",
    summary: "Register a new resident",
    request: { body: { content: { "application/json": { schema: RegisterBodySchema } } } },
    responses: {
      201: { description: "Registration created", content: { "application/json": { schema: RegisterResponseSchema } } },
      400: { description: "Validation error", content: { "application/json": { schema: errorSchema } } },
    },
  });

  registry.registerPath({
    method: "post",
    path: "/api/v1/auth/login",
    summary: "Login with phone and password",
    request: {
      headers: z.object({ "X-Client-App": z.enum(["flutter-resident", "react-web"]) }),
      body: { content: { "application/json": { schema: LoginBodySchema } } },
    },
    responses: {
      200: { description: "Login successful", content: { "application/json": { schema: LoginResponseSchema } } },
      403: { description: "Role not allowed or account not verified", content: { "application/json": { schema: errorSchema } } },
    },
  });

  registry.registerPath({
    method: "post",
    path: "/api/v1/auth/refresh",
    summary: "Refresh access token",
    request: { body: { content: { "application/json": { schema: RefreshBodySchema } } } },
    responses: { 200: { description: "New tokens issued", content: { "application/json": { schema: LoginResponseSchema } } } },
  });

  registry.registerPath({
    method: "get",
    path: "/api/v1/auth/me",
    summary: "Get current user",
    security: [{ bearerAuth: [] }],
    responses: { 200: { description: "User data", content: { "application/json": { schema: AuthUserSchema } } } },
  });

  // ---------------------------------------------------------------- FINANCE
  registry.registerPath({
    method: "get",
    path: "/api/v1/residents/me/balance",
    summary: "Get resident balance",
    security: [{ bearerAuth: [] }],
    request: { headers: z.object({ "X-Client-App": z.literal("flutter-resident") }) },
    responses: { 200: { description: "Resident balance", content: { "application/json": { schema: BalanceResponseSchema } } } },
  });

  registry.registerPath({
    method: "post",
    path: "/api/v1/payments",
    summary: "Create a payment (resident)",
    security: [{ bearerAuth: [] }],
    request: {
      headers: z.object({
        "X-Client-App": z.literal("flutter-resident"),
        "Idempotency-Key": z.string().optional(),
      }),
      body: { content: { "application/json": { schema: CreatePaymentBodySchema } } },
    },
    responses: {
      201: { description: "Payment created (PENDING)", content: { "application/json": { schema: PaymentResponseSchema } } },
      409: { description: "Duplicate reference number", content: { "application/json": { schema: errorSchema } } },
    },
  });

  registry.registerPath({
    method: "get",
    path: "/api/v1/payments/me",
    summary: "Resident lists own payments (paginated)",
    security: [{ bearerAuth: [] }],
    request: {
      headers: z.object({ "X-Client-App": z.literal("flutter-resident") }),
      query: paginationQuery.extend({ status: z.string().optional() }),
    },
    responses: { 200: { description: "Paginated list of payments" } },
  });

  registry.registerPath({
    method: "post",
    path: "/api/v1/admin/payments/{id}/approve",
    summary: "Admin approves a payment",
    security: [{ bearerAuth: [] }],
    request: {
      headers: z.object({ "X-Client-App": z.literal("react-web") }),
      params: z.object({ id: z.string().uuid() }),
    },
    responses: {
      200: { description: "Payment approved with allocations", content: { "application/json": { schema: ApprovePaymentResponseSchema } } },
      409: { description: "Payment is not pending", content: { "application/json": { schema: errorSchema } } },
    },
  });

  registry.registerPath({
    method: "post",
    path: "/api/v1/admin/payments/{id}/reject",
    summary: "Admin rejects a payment",
    security: [{ bearerAuth: [] }],
    request: {
      headers: z.object({ "X-Client-App": z.literal("react-web") }),
      params: z.object({ id: z.string().uuid() }),
      body: { content: { "application/json": { schema: RejectPaymentBodySchema } } },
    },
    responses: { 200: { description: "Payment rejected" } },
  });

  registry.registerPath({
    method: "post",
    path: "/api/v1/admin/payments/cash",
    summary: "Admin records a cash payment",
    security: [{ bearerAuth: [] }],
    request: {
      headers: z.object({ "X-Client-App": z.literal("react-web") }),
      body: {
        content: {
          "application/json": {
            schema: z.object({ userId: z.string().uuid(), amount: z.string() }),
          },
        },
      },
    },
    responses: { 201: { description: "Cash payment recorded" } },
  });

  registry.registerPath({
    method: "get",
    path: "/api/v1/admin/payments",
    summary: "Admin lists payments (paginated)",
    security: [{ bearerAuth: [] }],
    request: { query: paginationQuery.extend({ status: z.string().optional() }) },
    responses: { 200: { description: "Paginated list of payments" } },
  });

  // ---------------------------------------------------------------- ANNOUNCEMENTS
  registry.registerPath({
    method: "post",
    path: "/api/v1/announcements",
    summary: "Admin publishes an announcement (AI translation)",
    security: [{ bearerAuth: [] }],
    request: {
      headers: z.object({ "X-Client-App": z.literal("react-web") }),
      body: { content: { "application/json": { schema: CreateAnnouncementBodySchema } } },
    },
    responses: { 201: { description: "Announcement published", content: { "application/json": { schema: AnnouncementResponseSchema } } } },
  });

  registry.registerPath({
    method: "post",
    path: "/api/v1/announcements/preview",
    summary: "Preview announcement AI translations (does not save)",
    security: [{ bearerAuth: [] }],
    request: {
      headers: z.object({ "X-Client-App": z.literal("react-web") }),
      body: { content: { "application/json": { schema: CreateAnnouncementBodySchema } } },
    },
    responses: { 200: { description: "AI preview of translations and summaries" } },
  });

  registry.registerPath({
    method: "get",
    path: "/api/v1/announcements",
    summary: "List announcements (trilingual, paginated)",
    security: [{ bearerAuth: [] }],
    request: {
      headers: z.object({ "Accept-Language": z.enum(["AM", "OM", "EN", "am", "om", "en"]).optional() }),
      query: paginationQuery,
    },
    responses: { 200: { description: "Paginated list of announcements", content: { "application/json": { schema: z.array(AnnouncementResponseSchema) } } } },
  });

  registry.registerPath({
    method: "get",
    path: "/api/v1/announcements/{id}/read-stats",
    summary: "Announcement read stats",
    security: [{ bearerAuth: [] }],
    request: { params: z.object({ id: z.string().uuid() }) },
    responses: { 200: { description: "Read stats (total, read, unread, percent)" } },
  });

  // ---------------------------------------------------------------- REPORTS
  registry.registerPath({
    method: "post",
    path: "/api/v1/reports",
    summary: "Resident submits a maintenance report with optional photo",
    security: [{ bearerAuth: [] }],
    request: {
      headers: z.object({ "X-Client-App": z.literal("flutter-resident") }),
      body: {
        content: {
          "multipart/form-data": {
            schema: CreateReportBodySchema.extend({
              file: z.any().optional().openapi({ type: "string", format: "binary", description: "Optional photo of the issue" }),
            }),
          },
        },
      },
    },
    responses: { 201: { description: "Report created with AI triage", content: { "application/json": { schema: ReportResponseSchema } } } },
  });

  registry.registerPath({
    method: "get",
    path: "/api/v1/reports/me",
    summary: "Resident lists own reports (paginated)",
    security: [{ bearerAuth: [] }],
    request: { query: paginationQuery },
    responses: { 200: { description: "Paginated list of reports" } },
  });

  registry.registerPath({
    method: "get",
    path: "/api/v1/admin/reports",
    summary: "Admin lists condo reports (paginated)",
    security: [{ bearerAuth: [] }],
    request: {
      headers: z.object({ "X-Client-App": z.literal("react-web") }),
      query: paginationQuery.extend({ status: z.string().optional(), category: z.string().optional() }),
    },
    responses: { 200: { description: "Paginated list of reports", content: { "application/json": { schema: z.array(ReportResponseSchema) } } } },
  });

  registry.registerPath({
    method: "get",
    path: "/api/v1/admin/reports/{id}",
    summary: "Admin gets a report with its reply thread",
    security: [{ bearerAuth: [] }],
    request: {
      headers: z.object({ "X-Client-App": z.literal("react-web") }),
      params: z.object({ id: z.string().uuid() }),
    },
    responses: { 200: { description: "Report with responses" } },
  });

  registry.registerPath({
    method: "post",
    path: "/api/v1/admin/reports/{id}/assign",
    summary: "Admin assigns a report to a staff member",
    security: [{ bearerAuth: [] }],
    request: {
      headers: z.object({ "X-Client-App": z.literal("react-web") }),
      params: z.object({ id: z.string().uuid() }),
      body: {
        content: {
          "application/json": {
            schema: z.object({ assignedToId: z.string().uuid(), priority: z.string().optional() }),
          },
        },
      },
    },
    responses: { 200: { description: "Report assigned" } },
  });

  registry.registerPath({
    method: "patch",
    path: "/api/v1/admin/reports/{id}",
    summary: "Admin updates report status",
    security: [{ bearerAuth: [] }],
    request: {
      headers: z.object({ "X-Client-App": z.literal("react-web") }),
      params: z.object({ id: z.string().uuid() }),
      body: { content: { "application/json": { schema: UpdateReportStatusBodySchema } } },
    },
    responses: { 200: { description: "Report updated", content: { "application/json": { schema: ReportResponseSchema } } } },
  });

  // ---------------------------------------------------------------- SUPER ADMIN
  registry.registerPath({
    method: "post",
    path: "/api/v1/super/condos",
    summary: "Super Admin creates a new condominium",
    security: [{ bearerAuth: [] }],
    request: { body: { content: { "application/json": { schema: CreateCondoBodySchema } } } },
    responses: { 201: { description: "Condo created with generated code" } },
  });

  registry.registerPath({
    method: "get",
    path: "/api/v1/super/condos",
    summary: "Super Admin lists all condominiums (paginated)",
    security: [{ bearerAuth: [] }],
    request: { query: paginationQuery },
    responses: { 200: { description: "Paginated list of condos with resident counts" } },
  });

  registry.registerPath({
    method: "get",
    path: "/api/v1/super/condos/{id}",
    summary: "Super Admin gets condo detail",
    security: [{ bearerAuth: [] }],
    request: { params: z.object({ id: z.string().uuid() }) },
    responses: { 200: { description: "Condo detail with blocks, units, staff" } },
  });

  registry.registerPath({
    method: "get",
    path: "/api/v1/super/condos/{id}/summary",
    summary: "Super Admin gets condo summary counts (all modules)",
    security: [{ bearerAuth: [] }],
    request: { params: z.object({ id: z.string().uuid() }) },
    responses: { 200: { description: "Condo summary with counts for residents, payments, equbs, iddirs, reports, rooms, lost-found" } },
  });

  registry.registerPath({
    method: "post",
    path: "/api/v1/super/condos/{id}/admin",
    summary: "Super Admin assigns a condo admin by phone",
    security: [{ bearerAuth: [] }],
    request: {
      params: z.object({ id: z.string().uuid() }),
      body: {
        content: {
          "application/json": {
            schema: z.object({ phoneNumber: z.string().regex(/^\+251[97]\d{8}$/), fullName: z.string().min(2) }),
          },
        },
      },
    },
    responses: { 200: { description: "Admin assigned" } },
  });

  // Super Admin per-condo drilldown list endpoints
  registry.registerPath({
    method: "get",
    path: "/api/v1/super/condos/{id}/residents",
    summary: "Super Admin lists residents of a condo (paginated)",
    security: [{ bearerAuth: [] }],
    request: { params: z.object({ id: z.string().uuid() }), query: paginationQuery.extend({ status: z.string().optional() }) },
    responses: { 200: { description: "Paginated list of residents" } },
  });

  registry.registerPath({
    method: "get",
    path: "/api/v1/super/condos/{id}/payments",
    summary: "Super Admin lists payments of a condo (paginated)",
    security: [{ bearerAuth: [] }],
    request: { params: z.object({ id: z.string().uuid() }), query: paginationQuery.extend({ status: z.string().optional() }) },
    responses: { 200: { description: "Paginated list of payments" } },
  });

  registry.registerPath({
    method: "get",
    path: "/api/v1/super/condos/{id}/equbs",
    summary: "Super Admin lists Equbs of a condo (paginated)",
    security: [{ bearerAuth: [] }],
    request: { params: z.object({ id: z.string().uuid() }), query: paginationQuery.extend({ status: z.string().optional() }) },
    responses: { 200: { description: "Paginated list of Equbs" } },
  });

  registry.registerPath({
    method: "get",
    path: "/api/v1/super/condos/{id}/iddirs",
    summary: "Super Admin lists Iddirs of a condo (paginated)",
    security: [{ bearerAuth: [] }],
    request: { params: z.object({ id: z.string().uuid() }), query: paginationQuery },
    responses: { 200: { description: "Paginated list of Iddirs" } },
  });

  registry.registerPath({
    method: "get",
    path: "/api/v1/super/condos/{id}/reports",
    summary: "Super Admin lists maintenance reports of a condo (paginated)",
    security: [{ bearerAuth: [] }],
    request: { params: z.object({ id: z.string().uuid() }), query: paginationQuery.extend({ status: z.string().optional(), category: z.string().optional() }) },
    responses: { 200: { description: "Paginated list of reports" } },
  });

  registry.registerPath({
    method: "get",
    path: "/api/v1/super/condos/{id}/rooms",
    summary: "Super Admin lists room listings of a condo (paginated)",
    security: [{ bearerAuth: [] }],
    request: { params: z.object({ id: z.string().uuid() }), query: paginationQuery.extend({ status: z.string().optional() }) },
    responses: { 200: { description: "Paginated list of rooms" } },
  });

  registry.registerPath({
    method: "get",
    path: "/api/v1/super/condos/{id}/lost-found",
    summary: "Super Admin lists lost & found items of a condo (paginated)",
    security: [{ bearerAuth: [] }],
    request: { params: z.object({ id: z.string().uuid() }), query: paginationQuery.extend({ status: z.string().optional() }) },
    responses: { 200: { description: "Paginated list of lost & found items" } },
  });

  registry.registerPath({
    method: "get",
    path: "/api/v1/super/promotions",
    summary: "Super Admin lists all promotions (paginated)",
    security: [{ bearerAuth: [] }],
    request: { query: paginationQuery.extend({ status: z.string().optional() }) },
    responses: { 200: { description: "Paginated list of promotions across all statuses" } },
  });

  registry.registerPath({
    method: "post",
    path: "/api/v1/super/promotions/{id}/review",
    summary: "Super Admin reviews a promotion",
    security: [{ bearerAuth: [] }],
    request: {
      params: z.object({ id: z.string().uuid() }),
      body: { content: { "application/json": { schema: ReviewPromotionBodySchema } } },
    },
    responses: { 200: { description: "Promotion reviewed and published" } },
  });

  registry.registerPath({
    method: "post",
    path: "/api/v1/super/promotions/{id}/mark-paid",
    summary: "Super Admin marks a promotion as paid",
    security: [{ bearerAuth: [] }],
    request: { params: z.object({ id: z.string().uuid() }) },
    responses: { 200: { description: "Promotion marked as paid" } },
  });

  registry.registerPath({
    method: "get",
    path: "/api/v1/super/payments",
    summary: "Super Admin lists payments across all condos (paginated)",
    security: [{ bearerAuth: [] }],
    request: { query: paginationQuery.extend({ status: z.string().optional() }) },
    responses: { 200: { description: "Platform-wide payments list with condo info" } },
  });

  registry.registerPath({
    method: "get",
    path: "/api/v1/super/dashboard",
    summary: "Super Admin dashboard counts",
    security: [{ bearerAuth: [] }],
    responses: { 200: { description: "Counts of condos, residents, pending payments, pending promotions" } },
  });

  registry.registerPath({
    method: "get",
    path: "/api/v1/super/revenue",
    summary: "Super Admin platform revenue",
    security: [{ bearerAuth: [] }],
    responses: { 200: { description: "Platform revenue (from paid promotions) + resident payment totals" } },
  });

  registry.registerPath({
    method: "get",
    path: "/api/v1/super/audit-log",
    summary: "Super Admin recent audit log (paginated)",
    security: [{ bearerAuth: [] }],
    request: { query: paginationQuery },
    responses: { 200: { description: "Paginated list of audit log entries" } },
  });

  // Super-admin announcements CRUD
  registry.registerPath({
    method: "get",
    path: "/api/v1/super/announcements",
    summary: "Super Admin lists all announcements (paginated)",
    security: [{ bearerAuth: [] }],
    request: { query: paginationQuery },
    responses: { 200: { description: "Paginated list of announcements across all condos" } },
  });

  registry.registerPath({
    method: "post",
    path: "/api/v1/super/announcements",
    summary: "Super Admin creates an announcement (optionally targeting a condo)",
    security: [{ bearerAuth: [] }],
    request: {
      body: {
        content: {
          "application/json": {
            schema: CreateAnnouncementBodySchema.extend({ condoId: z.string().uuid().optional() }),
          },
        },
      },
    },
    responses: { 201: { description: "Announcement created" } },
  });

  registry.registerPath({
    method: "patch",
    path: "/api/v1/super/announcements/{id}",
    summary: "Super Admin updates an announcement",
    security: [{ bearerAuth: [] }],
    request: {
      params: z.object({ id: z.string().uuid() }),
      body: { content: { "application/json": { schema: CreateAnnouncementBodySchema.partial() } } },
    },
    responses: { 200: { description: "Announcement updated" } },
  });

  registry.registerPath({
    method: "delete",
    path: "/api/v1/super/announcements/{id}",
    summary: "Super Admin soft-deletes an announcement",
    security: [{ bearerAuth: [] }],
    request: { params: z.object({ id: z.string().uuid() }) },
    responses: { 200: { description: "Announcement deleted" } },
  });

  // Super Admin password reset for any user
  registry.registerPath({
    method: "post",
    path: "/api/v1/super/users/{id}/reset-password",
    summary: "Super Admin resets any user's password (returns temp password, forces change)",
    security: [{ bearerAuth: [] }],
    request: { params: z.object({ id: z.string().uuid() }) },
    responses: {
      200: { description: "Returns tempPassword + mustChangePassword: true" },
      404: { description: "User not found" },
    },
  });

  // ---------------------------------------------------------------- CONDO ADMIN
  registry.registerPath({
    method: "post",
    path: "/api/v1/admin/blocks",
    summary: "Admin creates a block",
    security: [{ bearerAuth: [] }],
    request: { body: { content: { "application/json": { schema: CreateBlockBodySchema } } } },
    responses: { 201: { description: "Block created" } },
  });

  registry.registerPath({
    method: "get",
    path: "/api/v1/admin/blocks",
    summary: "Admin lists blocks (paginated)",
    security: [{ bearerAuth: [] }],
    request: { query: paginationQuery },
    responses: { 200: { description: "Paginated list of blocks" } },
  });

  registry.registerPath({
    method: "post",
    path: "/api/v1/admin/units",
    summary: "Admin creates a unit",
    security: [{ bearerAuth: [] }],
    request: { body: { content: { "application/json": { schema: CreateUnitBodySchema } } } },
    responses: { 201: { description: "Unit created" } },
  });

  registry.registerPath({
    method: "get",
    path: "/api/v1/admin/units",
    summary: "Admin lists units (paginated)",
    security: [{ bearerAuth: [] }],
    request: { query: paginationQuery.extend({ blockId: z.string().uuid().optional() }) },
    responses: { 200: { description: "Paginated list of units" } },
  });

  registry.registerPath({
    method: "get",
    path: "/api/v1/admin/residents",
    summary: "Admin lists residents (paginated)",
    security: [{ bearerAuth: [] }],
    request: { query: paginationQuery.extend({ status: z.string().optional() }) },
    responses: { 200: { description: "Paginated list of residents" } },
  });

  registry.registerPath({
    method: "post",
    path: "/api/v1/admin/residents/{id}/reject",
    summary: "Admin rejects a resident registration",
    security: [{ bearerAuth: [] }],
    request: { params: z.object({ id: z.string().uuid() }) },
    responses: { 200: { description: "Resident rejected" } },
  });

  registry.registerPath({
    method: "post",
    path: "/api/v1/admin/residents/{id}/remind",
    summary: "Admin sends a reminder notification to a resident",
    security: [{ bearerAuth: [] }],
    request: {
      params: z.object({ id: z.string().uuid() }),
      body: { content: { "application/json": { schema: z.object({ message: z.string().min(1).max(500) }) } } },
    },
    responses: { 200: { description: "Reminder sent" } },
  });

  registry.registerPath({
    method: "post",
    path: "/api/v1/admin/residents/{id}/reset-password",
    summary: "Admin resets a resident's password (returns temp password, forces change)",
    security: [{ bearerAuth: [] }],
    request: { params: z.object({ id: z.string().uuid() }) },
    responses: {
      200: { description: "Returns tempPassword + mustChangePassword: true" },
      404: { description: "Resident not found in this condo" },
    },
  });

  // ---------------------------------------------------------------- EQUB
  registry.registerPath({
    method: "post",
    path: "/api/v1/equbs",
    summary: "Admin creates an Equb",
    security: [{ bearerAuth: [] }],
    request: { body: { content: { "application/json": { schema: CreateEqubBodySchema } } } },
    responses: { 201: { description: "Equb created", content: { "application/json": { schema: EqubResponseSchema } } } },
  });

  registry.registerPath({
    method: "get",
    path: "/api/v1/equbs",
    summary: "List Equbs (paginated)",
    security: [{ bearerAuth: [] }],
    request: { query: paginationQuery },
    responses: { 200: { description: "Paginated list of Equbs" } },
  });

  registry.registerPath({
    method: "post",
    path: "/api/v1/equbs/{id}/join-requests",
    summary: "Resident requests to join an Equb",
    security: [{ bearerAuth: [] }],
    request: { params: z.object({ id: z.string().uuid() }) },
    responses: { 201: { description: "Join request submitted" } },
  });

  registry.registerPath({
    method: "get",
    path: "/api/v1/admin/equbs/{id}/join-requests",
    summary: "Admin lists pending join requests for an Equb (paginated)",
    security: [{ bearerAuth: [] }],
    request: { params: z.object({ id: z.string().uuid() }), query: paginationQuery },
    responses: { 200: { description: "Paginated list of join requests" } },
  });

  registry.registerPath({
    method: "post",
    path: "/api/v1/admin/equbs/{id}/draw",
    summary: "Admin draws a random winner for the current round",
    security: [{ bearerAuth: [] }],
    request: { params: z.object({ id: z.string().uuid() }) },
    responses: { 200: { description: "Winner drawn and disbursement created", content: { "application/json": { schema: DrawWinnerResponseSchema } } } },
  });

  registry.registerPath({
    method: "post",
    path: "/api/v1/admin/equbs/{id}/close",
    summary: "Admin closes/completes an Equb",
    security: [{ bearerAuth: [] }],
    request: { params: z.object({ id: z.string().uuid() }) },
    responses: { 200: { description: "Equb closed" } },
  });

  // ---------------------------------------------------------------- IDDIR
  registry.registerPath({
    method: "post",
    path: "/api/v1/iddirs",
    summary: "Admin creates an Iddir",
    security: [{ bearerAuth: [] }],
    request: { body: { content: { "application/json": { schema: CreateIddirBodySchema } } } },
    responses: { 201: { description: "Iddir created" } },
  });

  registry.registerPath({
    method: "get",
    path: "/api/v1/iddirs",
    summary: "List Iddirs (paginated)",
    security: [{ bearerAuth: [] }],
    request: { query: paginationQuery },
    responses: { 200: { description: "Paginated list of Iddirs" } },
  });

  registry.registerPath({
    method: "post",
    path: "/api/v1/iddirs/{id}/claims",
    summary: "Resident submits a claim",
    security: [{ bearerAuth: [] }],
    request: {
      params: z.object({ id: z.string().uuid() }),
      body: { content: { "application/json": { schema: CreateClaimBodySchema } } },
    },
    responses: { 201: { description: "Claim submitted" } },
  });

  registry.registerPath({
    method: "get",
    path: "/api/v1/admin/iddirs/{id}/join-requests",
    summary: "Admin lists pending join requests for an Iddir (paginated)",
    security: [{ bearerAuth: [] }],
    request: { params: z.object({ id: z.string().uuid() }), query: paginationQuery },
    responses: { 200: { description: "Paginated list of join requests" } },
  });

  registry.registerPath({
    method: "get",
    path: "/api/v1/admin/iddirs/{id}/claims",
    summary: "Admin lists claims for an Iddir (paginated)",
    security: [{ bearerAuth: [] }],
    request: { params: z.object({ id: z.string().uuid() }), query: paginationQuery },
    responses: { 200: { description: "Paginated list of claims" } },
  });

  registry.registerPath({
    method: "post",
    path: "/api/v1/admin/iddirs/{id}/claims/{claimId}/approve",
    summary: "Admin approves a claim and creates disbursement",
    security: [{ bearerAuth: [] }],
    request: {
      params: z.object({ id: z.string().uuid(), claimId: z.string().uuid() }),
      body: { content: { "application/json": { schema: ApproveClaimBodySchema } } },
    },
    responses: { 200: { description: "Claim approved" } },
  });

  // ---------------------------------------------------------------- ROOMS & LOST/FOUND
  registry.registerPath({
    method: "post",
    path: "/api/v1/rooms",
    summary: "Resident lists a room for rent",
    security: [{ bearerAuth: [] }],
    request: { body: { content: { "application/json": { schema: CreateRoomBodySchema } } } },
    responses: { 201: { description: "Room listing created" } },
  });

  registry.registerPath({
    method: "get",
    path: "/api/v1/rooms",
    summary: "List room listings (paginated)",
    security: [{ bearerAuth: [] }],
    request: { query: paginationQuery },
    responses: { 200: { description: "Paginated list of room listings" } },
  });

  registry.registerPath({
    method: "patch",
    path: "/api/v1/rooms/{id}",
    summary: "Update room status",
    security: [{ bearerAuth: [] }],
    request: {
      params: z.object({ id: z.string().uuid() }),
      body: { content: { "application/json": { schema: UpdateRoomStatusBodySchema } } },
    },
    responses: { 200: { description: "Room status updated" } },
  });

  registry.registerPath({
    method: "post",
    path: "/api/v1/lost-found",
    summary: "Resident reports a lost/found item",
    security: [{ bearerAuth: [] }],
    request: { body: { content: { "application/json": { schema: CreateLostFoundBodySchema } } } },
    responses: { 201: { description: "Lost/found item created" } },
  });

  registry.registerPath({
    method: "get",
    path: "/api/v1/lost-found",
    summary: "List lost/found items (paginated)",
    security: [{ bearerAuth: [] }],
    request: { query: paginationQuery },
    responses: { 200: { description: "Paginated list of lost/found items" } },
  });

  registry.registerPath({
    method: "patch",
    path: "/api/v1/lost-found/{id}",
    summary: "Update lost/found item status",
    security: [{ bearerAuth: [] }],
    request: {
      params: z.object({ id: z.string().uuid() }),
      body: { content: { "application/json": { schema: UpdateLostFoundStatusBodySchema } } },
    },
    responses: { 200: { description: "Item status updated" } },
  });

  // ---------------------------------------------------------------- PROMOTIONS
  registry.registerPath({
    method: "post",
    path: "/api/v1/public/promotions",
    summary: "Business submits a promotion (public, no login)",
    request: { body: { content: { "application/json": { schema: CreatePromotionBodySchema } } } },
    responses: { 201: { description: "Promotion submitted for review" } },
  });

  registry.registerPath({
    method: "get",
    path: "/api/v1/public/promotions",
    summary: "List public promotions (no login, paginated)",
    request: { query: paginationQuery },
    responses: { 200: { description: "Paginated list of approved promotions" } },
  });

  registry.registerPath({
    method: "post",
    path: "/api/v1/admin/promotions",
    summary: "Condo admin submits a promotion on behalf of a business",
    security: [{ bearerAuth: [] }],
    request: {
      headers: z.object({ "X-Client-App": z.literal("react-web") }),
      body: { content: { "application/json": { schema: CreatePromotionBodySchema } } },
    },
    responses: { 201: { description: "Promotion submitted for review" } },
  });

  // ---------------------------------------------------------------- FILES
  registry.registerPath({
    method: "post",
    path: "/api/v1/files/upload",
    summary: "Upload a file (multipart). Returns URL for frontIdUrl/backIdUrl/receiptUrl.",
    security: [{ bearerAuth: [] }],
    request: {
      body: {
        content: {
          "multipart/form-data": {
            schema: z.object({ file: z.any().openapi({ type: "string", format: "binary" }) }),
          },
        },
      },
    },
    responses: { 201: { description: "File uploaded — returns { url, filename, size, mimetype }" } },
  });
    registry.registerPath({
    method: "post",
    path: "/api/v1/files/public-upload",
    summary: "Public file upload for resident registration (rate-limited per IP)",
    request: {
      body: {
        content: {
          "multipart/form-data": {
            schema: z.object({ file: z.any().openapi({ type: "string", format: "binary" }) }),
          },
        },
      },
    },
    responses: {
      201: { description: "File uploaded — returns { url, filename, size, mimetype }" },
      429: { description: "RATE_LIMITED" },
    },
  });
    // ---------------------------------------------------------------- CHAT
  registry.registerPath({
    method: "get",
    path: "/api/v1/chat/messages",
    summary: "List condo chat messages (paginated)",
    security: [{ bearerAuth: [] }],
    request: { query: paginationQuery },
    responses: { 200: { description: "Paginated list of chat messages" } },
  });

  registry.registerPath({
    method: "post",
    path: "/api/v1/chat/messages",
    summary: "Send a condo chat message (optionally reply to a message)",
    security: [{ bearerAuth: [] }],
    request: {
      body: {
        content: {
          "application/json": {
            schema: z.object({
              content: z.string().min(1).max(2000),
              replyToId: z.string().uuid().optional(),
              lostFoundId: z.string().uuid().optional(),
            }),
          },
        },
      },
    },
    responses: { 201: { description: "Message sent and broadcast via Socket.IO" } },
  });

  registry.registerPath({
    method: "delete",
    path: "/api/v1/chat/messages/{id}",
    summary: "Soft-delete own chat message",
    security: [{ bearerAuth: [] }],
    request: { params: z.object({ id: z.string().uuid() }) },
    responses: { 200: { description: "Message deleted" } },
  });

  registry.registerPath({
    method: "get",
    path: "/api/v1/chat/online",
    summary: "List user IDs currently connected to this condo's chat",
    security: [{ bearerAuth: [] }],
    responses: { 200: { description: "Array of userIds online" } },
  });

  // ---------------------------------------------------------------- NOTIFICATIONS
  registry.registerPath({
    method: "get",
    path: "/api/v1/notifications",
    summary: "List my notifications (paginated)",
    security: [{ bearerAuth: [] }],
    request: { query: paginationQuery },
    responses: { 200: { description: "Paginated list of notifications" } },
  });

  registry.registerPath({
    method: "get",
    path: "/api/v1/notifications/unread-count",
    summary: "Get unread notification count",
    security: [{ bearerAuth: [] }],
    responses: { 200: { description: "Unread count" } },
  });

  registry.registerPath({
    method: "post",
    path: "/api/v1/notifications/{id}/read",
    summary: "Mark a notification as read",
    security: [{ bearerAuth: [] }],
    request: { params: z.object({ id: z.string().uuid() }) },
    responses: { 200: { description: "Notification marked read" } },
  });

  registry.registerPath({
    method: "post",
    path: "/api/v1/notifications/mark-all-read",
    summary: "Mark all my notifications as read",
    security: [{ bearerAuth: [] }],
    responses: { 200: { description: "All marked read" } },
  });

  // ---------------------------------------------------------------- LOST-FOUND additions
  registry.registerPath({
    method: "get",
    path: "/api/v1/lost-found/{id}",
    summary: "Get a lost/found item detail",
    security: [{ bearerAuth: [] }],
    request: { params: z.object({ id: z.string().uuid() }) },
    responses: { 200: { description: "Item detail" } },
  });

  registry.registerPath({
    method: "post",
    path: "/api/v1/lost-found/{id}/claim",
    summary: "Claim a lost/found item",
    security: [{ bearerAuth: [] }],
    request: {
      params: z.object({ id: z.string().uuid() }),
      body: {
        content: {
          "application/json": {
            schema: z.object({ proofNote: z.string().max(500).optional() }),
          },
        },
      },
    },
    responses: { 200: { description: "Item claimed, pending admin verification" } },
  });

  registry.registerPath({
    method: "get",
    path: "/api/v1/public/condos/{code}/units",
    summary: "Get blocks and units for a condominium by code (public — for registration form)",
    request: { params: z.object({ code: z.string() }) },
    responses: {
      200: { description: "Condo info + blocks + units" },
      400: { description: "Invalid condominium code" },
    },
  });
}