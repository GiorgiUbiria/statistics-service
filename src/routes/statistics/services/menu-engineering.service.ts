import { AppConfigService } from '@core/config/app.config';
import { Injectable } from '@nestjs/common';
import { PrismaService } from '@services/prisma/prisma.service';
import { I18nContext, I18nService } from 'nestjs-i18n';

import { AveragePricePerCategoryResponse } from '../dto/average-price-per-category.dto';
import {
  ALLOWED_SORT_COLUMNS,
  ALLOWED_SORT_DIRECTIONS,
  MenuBreakdownResponse,
} from '../dto/menu-breakdown.dto';
import { MenuMixPercentageResponse } from '../dto/menu-mix-percentage.dto';
import { TopSellingMealsResponse } from '../dto/top-selling-meals.dto';
import { DateHelpers } from '../helpers/date-helpers';
import { isStaticProductImage } from '../helpers/static-product-images.helper';

@Injectable()
export class MenuEngineeringService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly i18n: I18nService,
    private readonly appConfig: AppConfigService
  ) {}

  private normalizeDateRange(startDate: Date | null, endDate: Date | null): [Date, Date] {
    const [defaultStart, defaultEnd] = DateHelpers.getLast30Days();
    const finalStart = startDate ?? defaultStart;
    const finalEnd = endDate ?? defaultEnd;
    return DateHelpers.normalizeDateRange(finalStart, finalEnd);
  }

  private buildProductImageUrl(
    productPicture: string | null,
    businessFolder: string | null,
    productTypeName: string | null
  ): string | null {
    // Static images are global and not tied to a business folder or env.
    if (isStaticProductImage(productPicture)) {
      if (!productTypeName) {
        return null;
      }

      const staticBaseUrl = this.appConfig.getStaticImageBaseUrl();
      const staticImagePath = `images/${productTypeName}/${productPicture}`;
      return `${staticBaseUrl}/${staticImagePath}`;
    }

    if (!productPicture) {
      return null;
    }

    if (!businessFolder || !productTypeName) {
      return null;
    }

    const baseUrl = this.appConfig.getImageBaseUrl();
    const imagePath = `images/${businessFolder}/${productTypeName}/${productPicture}`;

    return `${baseUrl}/${imagePath}`;
  }

  async getTopSellingMeals(
    businessId: number,
    startDate: Date | null,
    endDate: Date | null
  ): Promise<TopSellingMealsResponse> {
    const [start, end] = this.normalizeDateRange(startDate, endDate);

    const topMeals = await this.prisma.$queryRawUnsafe<
      {
        product_id: number;
        product_name: string | null;
        product_picture: string | null;
        business_folder: string | null;
        type_name: string | null;
        icon: string | null;
        sold: number;
      }[]
    >(
      `
      SELECT 
        p.product_id,
        p.product_name,
        p.product_picture,
        b.business_folder,
        pt.type_name,
        bpt.icon,
        COUNT(*) as sold
      FROM bringit_order_items oi
      INNER JOIN bringit_orders o ON oi.order_id = o.order_id
      INNER JOIN bringit_products p ON oi.source_product_id = p.product_id
      INNER JOIN bringit_business b ON o.business_id = b.business_id
      INNER JOIN bringit_product_type pt ON p.product_type_id = pt.type_id
      LEFT JOIN bringit_business_product_types bpt ON bpt.business_id = o.business_id 
        AND bpt.product_type_id = p.product_type_id 
        AND bpt.deleted = 0
      WHERE o.business_id = ?
        AND o.order_time >= ?
        AND o.order_time <= ?
        AND o.order_is_canceled = false
        AND oi.is_deleted = false
        AND oi.is_canceled = false
        AND oi.product_is_compensation = false
        AND oi.source_product_id > 0
        AND (oi.father_id IS NULL OR oi.father_id = '' OR oi.father_id = '0')
        AND p.product_status = true
        AND p.product_business_id = ?
        AND p.product_deal_id = 0
      GROUP BY p.product_id, p.product_name, p.product_picture, b.business_folder, pt.type_name, bpt.icon
      ORDER BY sold DESC, p.product_name ASC
      LIMIT 4
    `,
      businessId,
      start,
      end,
      businessId
    );

    const lowMeals = await this.prisma.$queryRawUnsafe<
      {
        product_id: number;
        product_name: string | null;
        product_picture: string | null;
        business_folder: string | null;
        type_name: string | null;
        icon: string | null;
        sold: number;
      }[]
    >(
      `
      SELECT 
        p.product_id,
        p.product_name,
        p.product_picture,
        b.business_folder,
        pt.type_name,
        bpt.icon,
        COUNT(*) as sold
      FROM bringit_order_items oi
      INNER JOIN bringit_orders o ON oi.order_id = o.order_id
      INNER JOIN bringit_products p ON oi.source_product_id = p.product_id
      INNER JOIN bringit_business b ON o.business_id = b.business_id
      INNER JOIN bringit_product_type pt ON p.product_type_id = pt.type_id
      LEFT JOIN bringit_business_product_types bpt ON bpt.business_id = o.business_id 
        AND bpt.product_type_id = p.product_type_id 
        AND bpt.deleted = 0
      WHERE o.business_id = ?
        AND o.order_time >= ?
        AND o.order_time <= ?
        AND o.order_is_canceled = false
        AND oi.is_deleted = false
        AND oi.is_canceled = false
        AND oi.product_is_compensation = false
        AND oi.source_product_id > 0
        AND (oi.father_id IS NULL OR oi.father_id = '' OR oi.father_id = '0')
        AND p.product_status = true
        AND p.product_business_id = ?
        AND p.product_deal_id = 0
      GROUP BY p.product_id, p.product_name, p.product_picture, b.business_folder, pt.type_name, bpt.icon
      ORDER BY sold ASC, p.product_name ASC
      LIMIT 4
    `,
      businessId,
      start,
      end,
      businessId
    );

    const lang = I18nContext.current()?.lang ?? 'en';
    const unknownProduct = this.i18n.t('statistics.products.unknown_product', { lang });
    const top_selling_meals = topMeals.map((item) => ({
      image_url: this.buildProductImageUrl(
        item.product_picture,
        item.business_folder,
        item.type_name
      ),
      title: item.product_name ?? unknownProduct,
      sold: Number(item.sold),
      icon: item.icon,
    }));

    const low_selling_meals = lowMeals.map((item) => ({
      image_url: this.buildProductImageUrl(
        item.product_picture,
        item.business_folder,
        item.type_name
      ),
      title: item.product_name ?? unknownProduct,
      sold: Number(item.sold),
      icon: item.icon,
    }));

    return {
      top_selling_meals,
      low_selling_meals,
    };
  }

  async getMenuMixPercentage(
    businessId: number,
    startDate: Date | null,
    endDate: Date | null
  ): Promise<MenuMixPercentageResponse> {
    const [start, end] = this.normalizeDateRange(startDate, endDate);

    const rawResults = await this.prisma.$queryRawUnsafe<
      {
        order_id: number;
        root_item_id: number;
        meal_total_price: number;
        order_total: number;
        total_paid: number;
        product_type_id: number;
        type_name: string;
      }[]
    >(
      `
      SELECT 
        o.order_id,
        oi.id as root_item_id,
        COALESCE(oi.item_final_price, oi.total_price, 0) 
        + COALESCE(
          (
            SELECT SUM(COALESCE(oi_child.item_final_price, oi_child.total_price, 0))
            FROM bringit_order_items oi_child
            WHERE oi_child.order_id = oi.order_id
              AND (
                oi_child.father_id = CAST(oi.id AS CHAR)
                OR EXISTS (
                  SELECT 1 FROM bringit_order_items oi_intermediate
                  WHERE oi_intermediate.order_id = oi.order_id
                    AND oi_intermediate.id = CAST(oi_child.father_id AS UNSIGNED)
                    AND oi_intermediate.father_id = CAST(oi.id AS CHAR)
                    AND oi_intermediate.is_deleted = false
                    AND oi_intermediate.is_canceled = false
                )
              )
              AND oi_child.is_deleted = false
              AND oi_child.is_canceled = false
              AND oi_child.product_is_compensation = false
          ),
          0
        ) AS meal_total_price,
        COALESCE(
          (
            SELECT SUM(oi2.total_price)
            FROM bringit_order_items oi2
            WHERE oi2.order_id = o.order_id
              AND oi2.is_deleted = false
              AND oi2.is_canceled = false
              AND oi2.product_is_compensation = false
              AND (oi2.father_id IS NULL OR oi2.father_id = '' OR oi2.father_id = '0')
          ),
          0
        )
        + COALESCE(o.order_delivery_price, 0)
        + COALESCE(o.order_site_fee, 0)
        - COALESCE(o.order_bringit_coupon, 0)
        - COALESCE(o.order_business_coupon, 0) AS order_total,
        COALESCE(
          (
            SELECT SUM(p.payment_price)
            FROM bringit_order_payments p
            WHERE p.order_id = o.order_id
              AND p.is_active = true
              AND p.cancellation_id IS NULL
          ),
          0
        ) AS total_paid,
        p.product_type_id,
        pt.type_name
      FROM bringit_order_items oi
      INNER JOIN bringit_orders o ON oi.order_id = o.order_id
      INNER JOIN bringit_products p ON oi.source_product_id = p.product_id
      INNER JOIN bringit_product_type pt ON p.product_type_id = pt.type_id
      WHERE o.business_id = ?
        AND o.order_time >= ?
        AND o.order_time <= ?
        AND o.order_is_canceled = false
        AND oi.is_deleted = false
        AND oi.is_canceled = false
        AND oi.product_is_compensation = false
        AND oi.source_product_id > 0
        AND (oi.father_id IS NULL OR oi.father_id = '' OR oi.father_id = '0')
        AND LOWER(pt.type_name) != 'discount'
        AND p.product_status = true
        AND p.product_business_id = ?
      ORDER BY o.order_id
    `,
      businessId,
      start,
      end,
      businessId
    );

    const itemsByOrder = new Map<number, typeof rawResults>();
    rawResults.forEach((item) => {
      const orderId = item.order_id;
      if (!itemsByOrder.has(orderId)) {
        itemsByOrder.set(orderId, []);
      }
      const orderItems = itemsByOrder.get(orderId);
      if (orderItems) {
        orderItems.push(item);
      }
    });

    const revenueByType = new Map<
      number,
      { type_name: string; revenue: number; itemsCount: number }
    >();

    itemsByOrder.forEach((items) => {
      if (items.length === 0) return;

      const firstItem = items[0]!;
      const orderTotal = Number(firstItem.order_total ?? 0);
      const totalPaidRaw = Number(firstItem.total_paid ?? 0);

      if (orderTotal <= 0 || totalPaidRaw <= 0) {
        // Skip fully unpaid or zero-total orders
        return;
      }

      // Normalize paid amount so that we never exceed the order total
      const paidAmount = Math.min(totalPaidRaw, orderTotal);
      const payCoefficient = paidAmount / orderTotal;

      items.forEach((item) => {
        const mealPrice = Number(item.meal_total_price ?? 0);
        if (mealPrice <= 0) return;

        const actualPrice = mealPrice * payCoefficient;

        if (!revenueByType.has(item.product_type_id)) {
          revenueByType.set(item.product_type_id, {
            type_name: item.type_name,
            revenue: 0,
            itemsCount: 0,
          });
        }

        const typeData = revenueByType.get(item.product_type_id)!;
        typeData.revenue += actualPrice;
        typeData.itemsCount += 1;
      });
    });

    let totalRevenue = 0;
    revenueByType.forEach((typeData) => {
      totalRevenue += typeData.revenue;
    });

    const typeDataArray: {
      label: string;
      point: number;
      total_sold: number;
      total_items_sold: number;
    }[] = [];

    revenueByType.forEach((typeData) => {
      const percentage = totalRevenue > 0 ? (typeData.revenue / totalRevenue) * 100 : 0;
      typeDataArray.push({
        label: typeData.type_name,
        point: DateHelpers.roundToTwoDecimals(percentage),
        total_sold: DateHelpers.roundToTwoDecimals(typeData.revenue),
        total_items_sold: typeData.itemsCount,
      });
    });

    typeDataArray.sort((a, b) => b.total_sold - a.total_sold);

    const labels = typeDataArray.map((item) => item.label);
    const revenue_per_period = typeDataArray.map((item) => ({
      point: item.point,
      total_sold: item.total_sold,
      total_items_sold: item.total_items_sold,
      currency: '₪' as const,
    }));

    return {
      chart_info: {
        labels,
        revenue_per_period,
      },
    };
  }

  async getAveragePricePerCategory(businessId: number): Promise<AveragePricePerCategoryResponse> {
    const rawResults = await this.prisma.$queryRawUnsafe<
      {
        product_type_id: number;
        type_name: string;
        avg_price: number;
      }[]
    >(
      `
      SELECT 
        bpt.id as product_type_id,
        bpt.name as type_name,
        AVG((p.product_delivery_price + p.product_not_delivery_price) / 2) as avg_price
      FROM bringit_products p
      INNER JOIN bringit_business_product_types bpt ON p.business_product_type_id = bpt.id
      INNER JOIN bringit_product_type pt ON p.product_type_id = pt.type_id
      WHERE p.product_business_id = ?
        AND p.product_status = 1
        AND p.product_deal_id = 0
        AND (p.product_delivery_price > 0 OR p.product_not_delivery_price > 0)
        AND bpt.deleted = 0
        AND LOWER(pt.type_name) != 'discount'
      GROUP BY bpt.id, bpt.name
      ORDER BY bpt.name
    `,
      businessId
    );

    const labels: string[] = [];
    const revenue_per_period: {
      point: number;
      currency?: string;
    }[] = [];

    rawResults.forEach((row) => {
      labels.push(row.type_name);
      revenue_per_period.push({
        point: DateHelpers.roundToTwoDecimals(Number(row.avg_price)),
        currency: '₪',
      });
    });

    return {
      chart_info: {
        labels,
        revenue_per_period,
      },
    };
  }

  private buildProductTypeFilter(
    productTypeId: number | null,
    businessId: number
  ): { filter: string; params: number[] } {
    if (productTypeId === null) {
      return { filter: '', params: [] };
    }
    return {
      filter: `INNER JOIN bringit_business_product_types bpt ON p.business_product_type_id = bpt.id
        AND bpt.id = ?
        AND bpt.business_id = ?
        AND bpt.deleted = 0`,
      params: [productTypeId, businessId],
    };
  }

  private getBaseWhereConditions(): string {
    return `WHERE o.business_id = ?
      AND o.order_time >= ?
      AND o.order_time <= ?
      AND o.order_is_canceled = false
      AND oi.is_deleted = false
      AND oi.is_canceled = false
      AND oi.product_is_compensation = false
      AND oi.source_product_id > 0
      AND (oi.father_id IS NULL OR oi.father_id = '' OR oi.father_id = '0')
      AND p.product_status = true
      AND p.product_business_id = ?`;
  }

  private async getTotalStats(
    businessId: number,
    start: Date,
    end: Date,
    productTypeFilter: string,
    productTypeParams: number[]
  ): Promise<{ totalItems: number; totalMealsSold: number }> {
    const totalStats = await this.prisma.$queryRawUnsafe<
      {
        total_items: bigint;
        total_meals_sold: bigint;
      }[]
    >(
      `
      SELECT 
        COUNT(DISTINCT source_counts.product_id) as total_items,
        COALESCE(SUM(source_counts.total_count), 0) as total_meals_sold
      FROM (
        SELECT 
          p.product_id,
          COUNT(*) as total_count
        FROM bringit_order_items oi
        INNER JOIN bringit_orders o ON oi.order_id = o.order_id
        INNER JOIN bringit_products p ON oi.source_product_id = p.product_id
        ${productTypeFilter}
        ${this.getBaseWhereConditions()}
        GROUP BY p.product_id
      ) as source_counts
    `,
      ...productTypeParams,
      businessId,
      start,
      end,
      businessId
    );

    return {
      totalItems: Number(totalStats[0]?.total_items ?? 0),
      totalMealsSold: Number(totalStats[0]?.total_meals_sold ?? 0),
    };
  }

  private async getPreviousPeriodSales(
    businessId: number,
    prevStart: Date,
    prevEnd: Date,
    productIds: number[],
    productTypeFilter: string,
    productTypeParams: number[]
  ): Promise<Map<number, number>> {
    if (productIds.length === 0) {
      return new Map();
    }

    const placeholders = productIds.map(() => '?').join(',');
    const previousPeriodData = await this.prisma.$queryRawUnsafe<
      {
        product_id: number;
        sales_count: number;
      }[]
    >(
      `
      SELECT 
        p.product_id,
        COUNT(*) as sales_count
      FROM bringit_order_items oi
      INNER JOIN bringit_orders o ON oi.order_id = o.order_id
      INNER JOIN bringit_products p ON oi.source_product_id = p.product_id
      ${productTypeFilter}
      ${this.getBaseWhereConditions()}
      AND p.product_id IN (${placeholders})
      GROUP BY p.product_id
    `,
      ...productTypeParams,
      businessId,
      prevStart,
      prevEnd,
      businessId,
      ...productIds
    );

    const previousSalesByProduct = new Map<number, number>();
    previousPeriodData.forEach((row) => {
      previousSalesByProduct.set(row.product_id, Number(row.sales_count));
    });

    return previousSalesByProduct;
  }

  private mapKebabCaseToInternalSortField(
    kebabCaseField: (typeof ALLOWED_SORT_COLUMNS)[number]
  ):
    | 'title'
    | 'pos_sales'
    | 'web_sales'
    | 'apps_sales'
    | 'mishloha_sales'
    | 'wolt_sales'
    | 'digital_menu_sales'
    | 'total_sales'
    | 'total_sales_percentage_ratio' {
    const mapping: Record<
      (typeof ALLOWED_SORT_COLUMNS)[number],
      | 'title'
      | 'pos_sales'
      | 'web_sales'
      | 'apps_sales'
      | 'mishloha_sales'
      | 'wolt_sales'
      | 'digital_menu_sales'
      | 'total_sales'
      | 'total_sales_percentage_ratio'
    > = {
      'meal-name': 'title',
      'sold-from-pos': 'pos_sales',
      'sold-from-web': 'web_sales',
      'sold-from-apps': 'apps_sales',
      'sold-from-mishloha': 'mishloha_sales',
      'sold-from-wolt': 'wolt_sales',
      'sold-from-digital-menu': 'digital_menu_sales',
      'total-number': 'total_sales',
      'ratio-of-total-sales': 'total_sales_percentage_ratio',
    };
    return mapping[kebabCaseField] ?? 'title';
  }

  private mapToMealsOfSales(
    data: {
      product_id: number;
      product_name: string | null;
      pos_sales: number;
      web_sales: number;
      apps_sales: number;
      mishloha_sales: number;
      wolt_sales: number;
      digital_menu_sales: number;
      total_sales: number;
    }[],
    previousSalesByProduct: Map<number, number>
  ) {
    return data.map((row) => {
      const posSales = Number(row.pos_sales);
      const webSales = Number(row.web_sales);
      const appsSales = Number(row.apps_sales);
      const mishlohaSales = Number(row.mishloha_sales);
      const woltSales = Number(row.wolt_sales);
      const digitalMenuSales = Number(row.digital_menu_sales);
      const totalSales = Number(row.total_sales);

      const previousTotalSales = previousSalesByProduct.get(row.product_id) ?? 0;
      const percentageRatio = DateHelpers.calculatePercentageRatio(totalSales, previousTotalSales);

      return {
        title: row.product_name ?? 'Unknown Product',
        pos_sales: posSales,
        web_sales: webSales,
        apps_sales: appsSales,
        mishloha_sales: mishlohaSales,
        wolt_sales: woltSales,
        digital_menu_sales: digitalMenuSales,
        total_sales: totalSales,
        total_sales_percentage_ratio: percentageRatio,
      };
    });
  }

  private getSqlSortColumn(sortBy: (typeof ALLOWED_SORT_COLUMNS)[number]): string | null {
    const sqlSortMap: Record<string, string> = {
      'sold-from-pos': 'pos_sales',
      'sold-from-web': 'web_sales',
      'sold-from-apps': 'apps_sales',
      'sold-from-mishloha': 'mishloha_sales',
      'sold-from-wolt': 'wolt_sales',
      'sold-from-digital-menu': 'digital_menu_sales',
      'total-number': 'total_sales',
    };
    return sqlSortMap[sortBy] ?? null;
  }

  private canSortInSql(sortBy: (typeof ALLOWED_SORT_COLUMNS)[number] | null): boolean {
    if (!sortBy) return false;
    const internalField = this.mapKebabCaseToInternalSortField(sortBy);
    return internalField !== 'title' && internalField !== 'total_sales_percentage_ratio';
  }

  async getMenuBreakdown(
    businessId: number,
    startDate: Date | null,
    endDate: Date | null,
    page = 1,
    pageSize = 10,
    productTypeId: number | null = null,
    sortBy: (typeof ALLOWED_SORT_COLUMNS)[number] | null = 'meal-name',
    sortDir: (typeof ALLOWED_SORT_DIRECTIONS)[number] | null = 'asc'
  ): Promise<MenuBreakdownResponse> {
    const [start, end] = this.normalizeDateRange(startDate, endDate);
    const [prevStart, prevEnd] = DateHelpers.getPreviousPeriod(start, end);
    const offset = (page - 1) * pageSize;

    const { filter: productTypeFilter, params: productTypeParams } = this.buildProductTypeFilter(
      productTypeId,
      businessId
    );

    const { totalItems, totalMealsSold } = await this.getTotalStats(
      businessId,
      start,
      end,
      productTypeFilter,
      productTypeParams
    );

    const finalSortBy = sortBy ?? 'meal-name';
    const finalSortDir = sortDir ?? 'asc';
    const canSortInSql = this.canSortInSql(finalSortBy);
    const sqlSortColumn = canSortInSql ? this.getSqlSortColumn(finalSortBy) : null;
    const orderByClause =
      sqlSortColumn && canSortInSql
        ? `ORDER BY ${sqlSortColumn} ${finalSortDir.toUpperCase()}`
        : '';

    const baseQuery = `
      WITH product_aggregated AS (
        SELECT 
          p.product_id,
          p.product_name,
          SUM(CASE WHEN o.order_added_by = 1 THEN 1 ELSE 0 END) as web_sales,
          SUM(CASE WHEN o.order_added_by = 2 THEN 1 ELSE 0 END) as apps_sales,
          SUM(CASE WHEN o.order_added_by = 3 THEN 1 ELSE 0 END) as pos_sales,
          SUM(CASE WHEN o.order_added_by = 4 THEN 1 ELSE 0 END) as digital_menu_sales,
          SUM(CASE WHEN o.order_added_by = 5 THEN 1 ELSE 0 END) as mishloha_sales,
          SUM(CASE WHEN o.order_added_by = 7 THEN 1 ELSE 0 END) as wolt_sales,
          COUNT(*) as total_sales
        FROM bringit_order_items oi
        INNER JOIN bringit_orders o ON oi.order_id = o.order_id
        INNER JOIN bringit_products p ON oi.source_product_id = p.product_id
        ${productTypeFilter}
        ${this.getBaseWhereConditions()}
        GROUP BY p.product_id, p.product_name
      )
      SELECT 
        product_id,
        product_name,
        CAST(pos_sales AS UNSIGNED) as pos_sales,
        CAST(web_sales AS UNSIGNED) as web_sales,
        CAST(apps_sales AS UNSIGNED) as apps_sales,
        CAST(mishloha_sales AS UNSIGNED) as mishloha_sales,
        CAST(wolt_sales AS UNSIGNED) as wolt_sales,
        CAST(digital_menu_sales AS UNSIGNED) as digital_menu_sales,
        CAST(total_sales AS UNSIGNED) as total_sales
      FROM product_aggregated
      ${orderByClause}
      ${canSortInSql ? `LIMIT ? OFFSET ?` : ''}
    `;

    const queryParams = [
      ...productTypeParams,
      businessId,
      start,
      end,
      businessId,
      ...(canSortInSql ? [pageSize, offset] : []),
    ];

    const currentPeriodData = await this.prisma.$queryRawUnsafe<
      {
        product_id: number;
        product_name: string | null;
        pos_sales: number;
        web_sales: number;
        apps_sales: number;
        mishloha_sales: number;
        wolt_sales: number;
        digital_menu_sales: number;
        total_sales: number;
      }[]
    >(baseQuery, ...queryParams);

    const productIds = currentPeriodData.map((row) => row.product_id);
    const previousSalesByProduct = await this.getPreviousPeriodSales(
      businessId,
      prevStart,
      prevEnd,
      productIds,
      productTypeFilter,
      productTypeParams
    );

    let mealsOfSales = this.mapToMealsOfSales(currentPeriodData, previousSalesByProduct);

    if (!canSortInSql) {
      mealsOfSales = this.sortMealsOfSales(mealsOfSales, finalSortBy, finalSortDir);
    }

    const paginatedMealsOfSales = canSortInSql
      ? mealsOfSales
      : mealsOfSales.slice(offset, offset + pageSize);

    const totalPages = Math.ceil(totalItems / pageSize);

    return {
      total_meals_sold: totalMealsSold,
      meals_of_sales: paginatedMealsOfSales,
      pagination: {
        current_page: page,
        page_size: pageSize,
        total_pages: totalPages,
        total_items: totalItems,
      },
    };
  }

  private sortMealsOfSales(
    mealsOfSales: {
      title: string;
      pos_sales: number;
      web_sales: number;
      apps_sales: number;
      mishloha_sales: number;
      wolt_sales: number;
      digital_menu_sales: number;
      total_sales: number;
      total_sales_percentage_ratio: number;
    }[],
    sortBy: (typeof ALLOWED_SORT_COLUMNS)[number],
    sortDir: (typeof ALLOWED_SORT_DIRECTIONS)[number]
  ) {
    const internalSortField = this.mapKebabCaseToInternalSortField(sortBy);

    const sortKeyMap: Record<
      | 'title'
      | 'pos_sales'
      | 'web_sales'
      | 'apps_sales'
      | 'mishloha_sales'
      | 'wolt_sales'
      | 'digital_menu_sales'
      | 'total_sales'
      | 'total_sales_percentage_ratio',
      (item: (typeof mealsOfSales)[number]) => string | number
    > = {
      title: (item) => item.title.toLowerCase(),
      pos_sales: (item) => item.pos_sales,
      web_sales: (item) => item.web_sales,
      apps_sales: (item) => item.apps_sales,
      mishloha_sales: (item) => item.mishloha_sales,
      wolt_sales: (item) => item.wolt_sales,
      digital_menu_sales: (item) => item.digital_menu_sales,
      total_sales: (item) => item.total_sales,
      total_sales_percentage_ratio: (item) => item.total_sales_percentage_ratio,
    };

    const getValue = sortKeyMap[internalSortField] ?? ((item) => item.title.toLowerCase());

    return [...mealsOfSales].sort((a, b) => {
      const aValue = getValue(a);
      const bValue = getValue(b);

      let comparison = 0;
      if (typeof aValue === 'string' && typeof bValue === 'string') {
        comparison = aValue.localeCompare(bValue);
      } else if (typeof aValue === 'number' && typeof bValue === 'number') {
        comparison = aValue - bValue;
      }

      return sortDir === 'asc' ? comparison : -comparison;
    });
  }
}
