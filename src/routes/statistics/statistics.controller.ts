import { ApiKeyGuard } from '@auth/guards/api-key.guard';
import { Body, Controller, Get, ParseIntPipe, Post, Query, UseGuards } from '@nestjs/common';
import { ZodValidationPipe } from '@shared/zod-validation.pipe';

import {
  ALLOWED_PAGE_SIZES,
  ALLOWED_SORT_COLUMNS,
  ALLOWED_SORT_DIRECTIONS,
  MenuBreakdownPostRequestSchema,
} from './dto/menu-breakdown.dto';
import { MenuEngineeringService } from './services/menu-engineering.service';
import { SalesInsightsService } from './services/sales-insights.service';

@Controller('statistics')
@UseGuards(ApiKeyGuard)
export class StatisticsController {
  constructor(
    private readonly salesInsightsService: SalesInsightsService,
    private readonly menuEngineeringService: MenuEngineeringService
  ) {}

  private parseDate(date?: string): Date | null {
    return date ? new Date(date) : null;
  }

  @Get('trends')
  async getStatisticsAndTrends(@Query('business_id', ParseIntPipe) businessId: number) {
    return this.salesInsightsService.getStatisticsAndTrends(businessId);
  }

  @Get('revenue-over-time')
  async getRevenueOverTime(
    @Query('business_id', ParseIntPipe) businessId: number,
    @Query('start_date') startDate?: string,
    @Query('end_date') endDate?: string
  ) {
    return this.salesInsightsService.getRevenueOverTime(
      businessId,
      this.parseDate(startDate),
      this.parseDate(endDate)
    );
  }

  @Get('orders-by-type')
  async getOrdersByType(
    @Query('business_id', ParseIntPipe) businessId: number,
    @Query('start_date') startDate?: string,
    @Query('end_date') endDate?: string
  ) {
    return this.salesInsightsService.getOrdersByTypeOverTime(
      businessId,
      this.parseDate(startDate),
      this.parseDate(endDate)
    );
  }

  @Get('orders-by-source')
  async getOrdersBySource(
    @Query('business_id', ParseIntPipe) businessId: number,
    @Query('start_date') startDate?: string,
    @Query('end_date') endDate?: string
  ) {
    return this.salesInsightsService.getOrdersBySourceOverTime(
      businessId,
      this.parseDate(startDate),
      this.parseDate(endDate)
    );
  }

  @Get('top-selling-meals')
  async getTopSellingMeals(
    @Query('business_id', ParseIntPipe) businessId: number,
    @Query('start_date') startDate?: string,
    @Query('end_date') endDate?: string
  ) {
    return this.menuEngineeringService.getTopSellingMeals(
      businessId,
      this.parseDate(startDate),
      this.parseDate(endDate)
    );
  }

  @Get('menu-mix-percentage')
  async getMenuMixPercentage(
    @Query('business_id', ParseIntPipe) businessId: number,
    @Query('start_date') startDate?: string,
    @Query('end_date') endDate?: string
  ) {
    return this.menuEngineeringService.getMenuMixPercentage(
      businessId,
      this.parseDate(startDate),
      this.parseDate(endDate)
    );
  }

  @Get('average-price-per-category')
  async getAveragePricePerCategory(@Query('business_id', ParseIntPipe) businessId: number) {
    return this.menuEngineeringService.getAveragePricePerCategory(businessId);
  }

  @Post('menu-breakdown')
  async getMenuBreakdown(
    @Body(new ZodValidationPipe({ schema: MenuBreakdownPostRequestSchema }))
    body: {
      business_id: number;
      start_date?: Date | null;
      end_date?: Date | null;
      page?: number;
      page_size?: number;
      product_type_id?: number | null;
      sort_by?: (typeof ALLOWED_SORT_COLUMNS)[number] | null;
      sort_dir?: (typeof ALLOWED_SORT_DIRECTIONS)[number] | null;
    }
  ) {
    const {
      business_id: businessId,
      start_date: startDate,
      end_date: endDate,
      page = 1,
      page_size: pageSize = 10,
      product_type_id: productTypeId = null,
      sort_by: sortBy = 'meal-name',
      sort_dir: sortDir = 'asc',
    } = body;

    return this.menuEngineeringService.getMenuBreakdown(
      businessId,
      startDate ?? null,
      endDate ?? null,
      page,
      pageSize as (typeof ALLOWED_PAGE_SIZES)[number],
      productTypeId,
      sortBy ?? null,
      sortDir ?? null
    );
  }
}
