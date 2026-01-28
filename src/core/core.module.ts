import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';

import { AppConfigService } from './config/app.config';
import { validateEnv } from './config/env.schema';
import { I18nCoreModule } from './i18n/i18n.module';
import { LoggerModule } from './logger/logger.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      cache: true,
      envFilePath: '.env',
      ignoreEnvFile: false,
      validate: validateEnv,
    }),
    LoggerModule,
    I18nCoreModule,
  ],
  providers: [AppConfigService],
  exports: [AppConfigService],
})
export class CoreModule {}
