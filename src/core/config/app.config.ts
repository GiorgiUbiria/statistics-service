import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

import { EnvType } from '../enum/env';

@Injectable()
export class AppConfigService {
  private cachedEnv?: EnvType;
  private cachedImageUrl?: string;
  private cachedStaticImageUrl?: string;
  private cachedCorsOrigins?: string[];

  constructor(private readonly config: ConfigService) {}

  getEnv(): EnvType {
    if (this.cachedEnv) {
      return this.cachedEnv;
    }
    this.cachedEnv = this.config.getOrThrow<EnvType>('NODE_ENV');
    return this.cachedEnv;
  }

  getImageBaseUrl(): string {
    if (this.cachedImageUrl) {
      return this.cachedImageUrl;
    }

    const env = this.getEnv();

    if (env === 'prod') {
      this.cachedImageUrl = 'https://sub.bringit.co.il';
      return this.cachedImageUrl;
    }

    const envPrefix = env === 'stg' ? 'stg' : env;
    const domain = ['dev', 'test'].includes(env) ? 'bringit.org.il' : 'bringit.co.il';

    this.cachedImageUrl = `https://sub.${envPrefix}.${domain}`;
    return this.cachedImageUrl;
  }

  /**
   * Static images (deals, generic drinks, pizza shapes, etc.) are hosted
   * on the production images domain and are not environment- or
   * business-specific.
   */
  getStaticImageBaseUrl(): string {
    if (this.cachedStaticImageUrl) {
      return this.cachedStaticImageUrl;
    }

    this.cachedStaticImageUrl = 'https://sub.bringit.co.il';
    return this.cachedStaticImageUrl;
  }

  getCorsOrigins(): string[] {
    if (this.cachedCorsOrigins) {
      return this.cachedCorsOrigins;
    }

    const env = this.getEnv();

    const origins: string[] = [];

    if (env !== 'prod') {
      origins.push('http://localhost:5173', 'http://localhost:5174');
    }

    const managementOrigins: Record<EnvType, string[]> = {
      dev: ['https://dev.management.bringit.org.il'],
      test: ['https://test.management.bringit.org.il'],
      stg: ['https://stg.management.bringit.co.il'],
      preprod: ['https://management.preprod.bringit.co.il'],
      prod: ['https://management.bringit.co.il'],
    };

    this.cachedCorsOrigins = [...origins, ...managementOrigins[env]];
    return this.cachedCorsOrigins;
  }
}
