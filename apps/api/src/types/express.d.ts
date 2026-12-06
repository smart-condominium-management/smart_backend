import { Role } from "@smart-condo/contracts";

declare global {
  namespace Express {
    interface Request {
      user?: {
        id: string;
        roles: Role[];
        condoId: string | null;
        unitId: string | null;
      };
      scope?: { condoId: string };
      validatedQuery?: unknown;
      validatedParams?: unknown;
    }
  }
}

export {};