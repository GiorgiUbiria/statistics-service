import type { Request } from 'express';
import type { bringit_business, bringit_business_settings } from 'generated/prisma/client';

export type BusinessWithSettings = bringit_business & {
  business_settings: bringit_business_settings[];
};

export interface AuthWorker {
  worker_id: number;
  worker_name: string | null;
  worker_phone: string | null;
  permissions?: {
    pos: boolean;
    kitchen: boolean;
    management: boolean;
    openCloseBusiness: boolean;
  };
}

export interface AuthUser {
  business: BusinessWithSettings;
  worker: AuthWorker | null;
}

export interface RequestWithUser extends Request {
  user?: AuthUser;
}
