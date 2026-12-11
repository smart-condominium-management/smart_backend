import { OpenAPIRegistry } from "@asteasolutions/zod-to-openapi";
import { z } from "zod";

// Import all the schemas we've built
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

// Utility to build standard responses
const errorSchema = z.object({
  error: z.object({
    code: z.string(),
    message: z.string(),
    details: z.array(z.object({ field: z.string(), issue: z.string() })).optional(),
  }),
});

export function registerAllPaths(registry: OpenAPIRegistry) {
  // ---------------------------------------------------------------- AUTH
  registry.registerPath({
    method: "post",
    path: "/api/v1/auth/register",
    summary: "Register a new resident",
    request: {
      body: { content: { "application/json": { schema: RegisterBodySchema } } },
    },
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

  // --- NEW: Cash payment ---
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
            schema: z.object({
              userId: z.string().uuid(),
              amount: z.string(),
            }),
          },
        },
      },
    },
    responses: { 201: { description: "Cash payment recorded" } },
  });

  // --- NEW: Admin lists payments ---
  registry.registerPath({
    method: "get",
    path: "/api/v1/admin/payments",
    summary: "Admin lists payments",
    security: [{ bearerAuth: [] }],
    responses: { 200: { description: "List of payments" } },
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

  // --- NEW: Announcement preview ---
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
    summary: "List announcements (trilingual)",
    security: [{ bearerAuth: [] }],
    request: { headers: z.object({ "Accept-Language": z.enum(["AM", "OM", "EN"]).optional() }) },
    responses: { 200: { description: "List of announcements", content: { "application/json": { schema: z.array(AnnouncementResponseSchema) } } } },
  });

  // ---------------------------------------------------------------- REPORTS
  registry.registerPath({
    method: "post",
    path: "/api/v1/reports",
    summary: "Resident submits a maintenance report with optional photo",
    security: [{ bearerAuth: [] }],
    request: {
      headers: z.object({ "X-Client-App": z.literal("flutter-resident") }),
      body: { content: { "multipart/form-data": { schema: CreateReportBodySchema } } },
    },
    responses: { 201: { description: "Report created with AI triage", content: { "application/json": { schema: ReportResponseSchema } } } },
  });

  registry.registerPath({
    method: "get",
    path: "/api/v1/admin/reports",
    summary: "Admin lists condo reports",
    security: [{ bearerAuth: [] }],
    request: {
      headers: z.object({ "X-Client-App": z.literal("react-web") }),
      query: z.object({ status: z.string().optional(), category: z.string().optional() }),
    },
    responses: { 200: { description: "List of reports", content: { "application/json": { schema: z.array(ReportResponseSchema) } } } },
  });

  // --- NEW: Get report thread ---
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

  // --- NEW: Assign report ---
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
            schema: z.object({
              assignedToId: z.string().uuid(),
              priority: z.string().optional(),
            }),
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

  // ---------------------------------------------------------------- SUPER ADMIN & CONDO
  registry.registerPath({
    method: "post",
    path: "/api/v1/super/condos",
    summary: "Super Admin creates a new condominium",
    security: [{ bearerAuth: [] }],
    request: { body: { content: { "application/json": { schema: CreateCondoBodySchema } } } },
    responses: { 201: { description: "Condo created with generated code" } },
  });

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
    summary: "Admin lists blocks",
    security: [{ bearerAuth: [] }],
    responses: { 200: { description: "List of blocks" } },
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
    summary: "Admin lists units",
    security: [{ bearerAuth: [] }],
    responses: { 200: { description: "List of units" } },
  });

  // --- NEW: Admin lists residents ---
  registry.registerPath({
    method: "get",
    path: "/api/v1/admin/residents",
    summary: "Admin lists residents",
    security: [{ bearerAuth: [] }],
    responses: { 200: { description: "List of residents" } },
  });

  // --- NEW: Reject resident ---
  registry.registerPath({
    method: "post",
    path: "/api/v1/admin/residents/{id}/reject",
    summary: "Admin rejects a resident registration",
    security: [{ bearerAuth: [] }],
    request: { params: z.object({ id: z.string().uuid() }) },
    responses: { 200: { description: "Resident rejected" } },
  });

  // --- NEW: Send reminder ---
  registry.registerPath({
    method: "post",
    path: "/api/v1/admin/residents/{id}/remind",
    summary: "Admin sends a reminder notification to a resident",
    security: [{ bearerAuth: [] }],
    request: {
      params: z.object({ id: z.string().uuid() }),
      body: {
        content: {
          "application/json": {
            schema: z.object({ message: z.string().min(1).max(500) }),
          },
        },
      },
    },
    responses: { 200: { description: "Reminder sent" } },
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

  // --- NEW: Equb join path (canonical: join-requests) ---
  registry.registerPath({
    method: "post",
    path: "/api/v1/equbs/{id}/join-requests",
    summary: "Resident requests to join an Equb",
    security: [{ bearerAuth: [] }],
    request: { params: z.object({ id: z.string().uuid() }) },
    responses: { 201: { description: "Join request submitted" } },
  });

  registry.registerPath({
    method: "post",
    path: "/api/v1/admin/equbs/{id}/draw",
    summary: "Admin draws a random winner for the current round",
    security: [{ bearerAuth: [] }],
    request: { params: z.object({ id: z.string().uuid() }) },
    responses: { 200: { description: "Winner drawn and disbursement created", content: { "application/json": { schema: DrawWinnerResponseSchema } } } },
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

  // --- NEW: Admin lists Iddir claims ---
  registry.registerPath({
    method: "get",
    path: "/api/v1/admin/iddirs/{id}/claims",
    summary: "Admin lists claims for an Iddir",
    security: [{ bearerAuth: [] }],
    request: { params: z.object({ id: z.string().uuid() }) },
    responses: { 200: { description: "List of claims" } },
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
    summary: "List room listings",
    security: [{ bearerAuth: [] }],
    responses: { 200: { description: "List of room listings" } },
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
    summary: "List lost/found items",
    security: [{ bearerAuth: [] }],
    responses: { 200: { description: "List of lost/found items" } },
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
    summary: "List public promotions (no login)",
    responses: { 200: { description: "List of approved promotions" } },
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
}