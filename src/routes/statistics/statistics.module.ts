import { AuthModule } from '@auth/auth.module';
import { CoreModule } from '@core/core.module';
import { Module } from '@nestjs/common';
import { PrismaModule } from '@services/prisma/prisma.module';

import { MenuEngineeringService } from './services/menu-engineering.service';
import { SalesInsightsService } from './services/sales-insights.service';
import { StatisticsController } from './statistics.controller';

@Module({
  imports: [CoreModule, PrismaModule, AuthModule],
  controllers: [StatisticsController],
  providers: [SalesInsightsService, MenuEngineeringService],
})
export class StatisticsModule {}
