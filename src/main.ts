import 'reflect-metadata';

import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import { Logger } from 'nestjs-pino';

import { AppModule } from './app.module';
import { AppConfigService } from './core/config/app.config';
import { AllExceptionsFilter } from './interceptors/error-response-format.interceptor';
import { ResponseFormatInterceptor } from './interceptors/success-response-format.interceptor';

async function bootstrap() {
  const app = await NestFactory.create(AppModule, { bufferLogs: true });
  app.useLogger(app.get(Logger));

  const appConfig = app.get(AppConfigService);
  app.enableCors({
    origin: appConfig.getCorsOrigins(),
  });

  const config = app.get(ConfigService);
  const port = config.get<number>('PORT', 3000);

  app.useGlobalInterceptors(new ResponseFormatInterceptor());
  app.useGlobalFilters(new AllExceptionsFilter());

  app.enableShutdownHooks();
  await app.listen(port);
}
bootstrap().catch((err) => {
  console.log(err);
});
