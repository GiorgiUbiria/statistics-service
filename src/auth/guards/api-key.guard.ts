import { CanActivate, ExecutionContext, Injectable, UnauthorizedException } from '@nestjs/common';
import { Request } from 'express';

import { PrismaService } from '@/services/prisma/prisma.service';
import { RequestWithUser } from '@/types/auth';

@Injectable()
export class ApiKeyGuard implements CanActivate {
  constructor(private readonly prisma: PrismaService) {}

  async canActivate(ctx: ExecutionContext): Promise<boolean> {
    const req = ctx.switchToHttp().getRequest<RequestWithUser>();

    const apiKey =
      this.getHeader(req, 'apikey') ??
      this.getHeader(req, 'Apikey') ??
      this.getQuery(req, 'apikey') ??
      this.getQuery(req, 'Apikey');

    if (!apiKey) {
      throw new UnauthorizedException('Key not found');
    }

    const now = new Date();

    const auth = await this.prisma.bringit_business_authentication.findFirst({
      where: {
        business_authentication_api_key: apiKey,
        login_valid_until: { gt: now },
      },
    });

    if (!auth) {
      throw new UnauthorizedException('Login required');
    }

    return true;
  }

  private getHeader(req: Request, name: string): string | undefined {
    const value = req.headers[name.toLowerCase()];
    return typeof value === 'string' ? value : undefined;
  }

  private getQuery(req: Request, name: string): string | undefined {
    const value = req.query[name];
    return typeof value === 'string' ? value : undefined;
  }
}
