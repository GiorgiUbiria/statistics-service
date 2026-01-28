import { Injectable } from '@nestjs/common';
import { PrismaService } from '@services/prisma/prisma.service';
import { I18nContext, I18nService } from 'nestjs-i18n';

import { OrdersBySourceResponse } from '../dto/orders-by-source.dto';
import { OrdersByTypeResponse } from '../dto/orders-by-type.dto';
import { RevenueOverTimeResponse } from '../dto/revenue-over-time.dto';
import { StatisticsTrendItem } from '../dto/statistics-trends.dto';
import { DateHelpers } from '../helpers/date-helpers';
import { OrderSourceHelper } from '../helpers/order-source.helper';
import { OrderTypeHelper } from '../helpers/order-type.helper';
import { PaymentTypeHelper } from '../helpers/payment-type.helper';
import { TimePeriodHelper } from '../helpers/time-period.helper';

interface PeriodMetrics {
  totalRevenue: number;
  totalOrders: number;
  averageOrderAmount: number;
  averageOrdersPerDay: number;
}

@Injectable()
export class SalesInsightsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly i18n: I18nService
  ) {}

  private getCurrentLang(): string | undefined {
    return I18nContext.current()?.lang;
  }

  private normalizeDateRange(startDate: Date | null, endDate: Date | null): [Date, Date] {
    const [defaultStart, defaultEnd] = DateHelpers.getLast30Days();
    const finalStart = startDate ?? defaultStart;
    const finalEnd = endDate ?? defaultEnd;
    return DateHelpers.normalizeDateRange(finalStart, finalEnd);
  }

  async getStatisticsAndTrends(businessId: number): Promise<{
    statistics_and_trends: StatisticsTrendItem[];
  }> {
    const [last30Start, last30End] = DateHelpers.getLast30Days();
    const [prev30Start, prev30End] = DateHelpers.getPrevious30Days();

    const [last30Metrics, prev30Metrics] = await Promise.all([
      this.calculatePeriodMetrics(businessId, last30Start, last30End),
      this.calculatePeriodMetrics(businessId, prev30Start, prev30End),
    ]);

    const lang = this.getCurrentLang();
    const statistics_and_trends: StatisticsTrendItem[] = [
      {
        title: this.i18n.t('statistics.statistics_and_trends.total_revenue', { lang }),
        current: last30Metrics.totalRevenue,
        previous: prev30Metrics.totalRevenue,
        percentage_ratio: DateHelpers.calculatePercentageRatio(
          last30Metrics.totalRevenue,
          prev30Metrics.totalRevenue
        ),
        currency: '₪',
      },
      {
        title: this.i18n.t('statistics.statistics_and_trends.total_orders', { lang }),
        current: last30Metrics.totalOrders,
        previous: prev30Metrics.totalOrders,
        percentage_ratio: DateHelpers.calculatePercentageRatio(
          last30Metrics.totalOrders,
          prev30Metrics.totalOrders
        ),
      },
      {
        title: this.i18n.t('statistics.statistics_and_trends.average_order_amount', { lang }),
        current: last30Metrics.averageOrderAmount,
        previous: prev30Metrics.averageOrderAmount,
        percentage_ratio: DateHelpers.calculatePercentageRatio(
          last30Metrics.averageOrderAmount,
          prev30Metrics.averageOrderAmount
        ),
        currency: '₪',
      },
      {
        title: this.i18n.t('statistics.statistics_and_trends.average_orders_per_day', { lang }),
        current: last30Metrics.averageOrdersPerDay,
        previous: prev30Metrics.averageOrdersPerDay,
        percentage_ratio: DateHelpers.calculatePercentageRatio(
          last30Metrics.averageOrdersPerDay,
          prev30Metrics.averageOrdersPerDay
        ),
      },
    ];

    return { statistics_and_trends };
  }

  private async calculatePeriodMetrics(
    businessId: number,
    startDate: Date,
    endDate: Date
  ): Promise<PeriodMetrics> {
    // Get valid order IDs excluding orders where all items are deleted or cancelled
    const validOrderIds = await this.prisma.$queryRawUnsafe<{ order_id: number }[]>(
      `
      SELECT DISTINCT o.order_id
      FROM bringit_orders o
      WHERE o.business_id = ?
        AND o.order_time >= ?
        AND o.order_time <= ?
        AND o.order_is_canceled = false
        AND EXISTS (
          SELECT 1 FROM bringit_order_items oi
          WHERE oi.order_id = o.order_id
          AND oi.is_deleted = false
          AND oi.is_canceled = false
        )
      `,
      businessId,
      startDate,
      endDate
    );

    const orderIds = validOrderIds.map((order) => order.order_id);

    let totalRevenue = 0;
    if (orderIds.length > 0) {
      const revenueResult = await this.prisma.bringit_order_payments.aggregate({
        where: {
          order_id: { in: orderIds },
          is_active: true,
          cancellation_id: null,
        },
        _sum: { payment_price: true },
      });
      totalRevenue = revenueResult._sum.payment_price ?? 0;
    }

    const ordersCount = orderIds.length;

    const averageOrderAmount = ordersCount > 0 ? totalRevenue / ordersCount : 0;
    const daysDiff = Math.ceil((endDate.getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24));
    const averageOrdersPerDay = daysDiff > 0 ? ordersCount / daysDiff : 0;

    return {
      totalRevenue: DateHelpers.roundToTwoDecimals(totalRevenue),
      totalOrders: ordersCount,
      averageOrderAmount: DateHelpers.roundToTwoDecimals(averageOrderAmount),
      averageOrdersPerDay: DateHelpers.roundToTwoDecimals(averageOrdersPerDay),
    };
  }

  async getRevenueOverTime(
    businessId: number,
    startDate: Date | null,
    endDate: Date | null
  ): Promise<RevenueOverTimeResponse> {
    const [start, end] = this.normalizeDateRange(startDate, endDate);
    const periodType = TimePeriodHelper.getPeriodType(start, end);
    const dateFormatSql = TimePeriodHelper.getDateFormatSql('p', periodType);

    const rawResults = await this.prisma.$queryRawUnsafe<
      {
        period: string;
        payment_type: string;
        total_revenue: number;
        transaction_count: number;
      }[]
    >(
      `
      SELECT 
        ${dateFormatSql} as period,
        p.payment_type,
        COALESCE(SUM(p.payment_price), 0) as total_revenue,
        COUNT(*) as transaction_count
      FROM bringit_order_payments p
      INNER JOIN bringit_orders o ON p.order_id = o.order_id
      WHERE o.business_id = ?
        AND p.payment_time >= ?
        AND p.payment_time <= ?
        AND o.order_is_canceled = false
        AND p.is_active = true
        AND p.cancellation_id IS NULL
        AND EXISTS (
          SELECT 1 FROM bringit_order_items oi
          WHERE oi.order_id = o.order_id
          AND oi.is_deleted = false
          AND oi.is_canceled = false
        )
      GROUP BY period, p.payment_type
      ORDER BY period, p.payment_type
    `,
      businessId,
      start,
      end
    );

    const labels = TimePeriodHelper.generateLabels(start, end, periodType);
    const paymentTypes = ['cash', 'credit', 'mishloha', 'wolt'] as const;
    const revenueByType: Record<string, Record<string, number>> = {};
    const totalsByType: Record<string, { revenue: number; count: number }> = {};

    paymentTypes.forEach((type) => {
      revenueByType[type] = {};
      labels.forEach((label) => {
        revenueByType[type]![label] = 0;
      });
      totalsByType[type] = { revenue: 0, count: 0 };
    });

    let totalRevenue = 0;
    rawResults.forEach((row) => {
      const normalizedType = PaymentTypeHelper.normalizePaymentType(row.payment_type);
      const periodLabel = TimePeriodHelper.formatLabel(row.period, periodType);

      if (paymentTypes.includes(normalizedType as (typeof paymentTypes)[number])) {
        const revenue = Number(row.total_revenue);
        revenueByType[normalizedType]![periodLabel] = revenue;
        const typeData = totalsByType[normalizedType];
        if (typeData) {
          typeData.revenue += revenue;
          typeData.count += Number(row.transaction_count);
        }
        totalRevenue += revenue;
      }
    });

    const i18nContext = I18nContext.current();
    const lang = this.getCurrentLang();
    const revenue_per_period = paymentTypes.map((type) => ({
      title: PaymentTypeHelper.getDisplayName(type, i18nContext),
      currency: '₪',
      points: labels.map((label) => revenueByType[type]?.[label] ?? 0),
    }));

    const reports = paymentTypes.map((type) => {
      const typeData = totalsByType[type]!;
      const avgAmount = typeData.count > 0 ? typeData.revenue / typeData.count : 0;

      return {
        title: PaymentTypeHelper.getDisplayName(type, i18nContext),
        report_items: [
          {
            title: this.i18n.t('statistics.reports.total_amount', { lang }),
            item: {
              currency: '₪',
              value: DateHelpers.roundToTwoDecimals(typeData.revenue),
            },
          },
          {
            title: this.i18n.t('statistics.reports.number_of_transactions', { lang }),
            item: { value: typeData.count },
          },
          {
            title: this.i18n.t('statistics.reports.average_amount_per_transaction', { lang }),
            item: {
              currency: '₪',
              value: DateHelpers.roundToTwoDecimals(avgAmount),
            },
          },
        ],
      };
    });

    return {
      chart_info: {
        labels,
        revenue_per_period,
      },
      date_range: {
        from: DateHelpers.formatLocalDateToISO(start, false),
        to: DateHelpers.formatLocalDateToISO(end, true),
      },
      report_info: {
        total_revenue_per_period: {
          revenue: DateHelpers.roundToTwoDecimals(totalRevenue),
          currency: '₪',
        },
        reports,
      },
    };
  }

  async getOrdersByTypeOverTime(
    businessId: number,
    startDate: Date | null,
    endDate: Date | null
  ): Promise<OrdersByTypeResponse> {
    const [start, end] = this.normalizeDateRange(startDate, endDate);
    const periodType = TimePeriodHelper.getPeriodType(start, end);
    const dateFormatSql = TimePeriodHelper.getDateFormatSql('o', periodType);

    const rawResults = await this.prisma.$queryRawUnsafe<
      {
        period: string;
        order_id: number;
        order_type: string;
        order_total: number;
        total_paid: number;
      }[]
    >(
      `
      SELECT 
        ${dateFormatSql} as period,
        o.order_id,
        CASE
          WHEN o.order_table_id > 0 THEN 'table'
          WHEN LOWER(COALESCE(o.order_delivery_option, '')) = 'table' THEN 'table'
          WHEN o.order_is_delivery = true THEN 'delivery'
          WHEN LOWER(COALESCE(o.order_delivery_option, '')) = 'delivery' THEN 'delivery'
          ELSE 'pickup'
        END as order_type,
        COALESCE(
          (SELECT SUM(oi.total_price)
           FROM bringit_order_items oi
           WHERE oi.order_id = o.order_id
             AND oi.is_deleted = false
             AND oi.is_canceled = false), 0
        ) + COALESCE(o.order_delivery_price, 0) + COALESCE(o.order_site_fee, 0)
        - COALESCE(o.order_bringit_coupon, 0) - COALESCE(o.order_business_coupon, 0) as order_total,
        COALESCE(
          (SELECT SUM(p.payment_price)
           FROM bringit_order_payments p
           WHERE p.order_id = o.order_id
             AND p.is_active = true
             AND p.cancellation_id IS NULL), 0
        ) as total_paid
      FROM bringit_orders o
      WHERE o.business_id = ?
        AND o.order_time >= ?
        AND o.order_time <= ?
        AND o.order_is_canceled = false
        AND EXISTS (
          SELECT 1 FROM bringit_order_items oi
          WHERE oi.order_id = o.order_id
          AND oi.is_deleted = false
          AND oi.is_canceled = false
        )
      ORDER BY period, order_type, o.order_id
    `,
      businessId,
      start,
      end
    );

    const labels = TimePeriodHelper.generateLabels(start, end, periodType);
    const orderTypes = ['table', 'pickup', 'delivery'] as const;
    const ordersByType: Record<string, Record<string, number>> = {};
    const totalsByType: Record<
      string,
      {
        order_count: number;
        total_amount: number;
        avg_amount: number;
        total_paid: number;
        total_not_paid: number;
      }
    > = {};

    orderTypes.forEach((type) => {
      ordersByType[type] = {};
      labels.forEach((label) => {
        ordersByType[type]![label] = 0;
      });
      totalsByType[type] = {
        order_count: 0,
        total_amount: 0,
        avg_amount: 0,
        total_paid: 0,
        total_not_paid: 0,
      };
    });

    rawResults.forEach((row) => {
      const orderType = row.order_type as (typeof orderTypes)[number];

      if (orderTypes.includes(orderType)) {
        const periodLabel = TimePeriodHelper.formatLabel(row.period, periodType);
        const orderTotal = Number(row.order_total);
        const totalPaidRaw = Number(row.total_paid);

        // Count order in chart
        ordersByType[orderType]![periodLabel] = (ordersByType[orderType]![periodLabel] ?? 0) + 1;

        const typeData = totalsByType[orderType];
        if (typeData) {
          typeData.order_count += 1;
          typeData.total_amount += orderTotal;

          // Normalize paid/unpaid so that paid_amount + unpaid_amount = order_total
          const paidAmount = Math.min(totalPaidRaw, orderTotal);
          const unpaidAmount = Math.max(orderTotal - totalPaidRaw, 0);

          typeData.total_paid += paidAmount;
          typeData.total_not_paid += unpaidAmount;
        }
      }
    });

    orderTypes.forEach((type) => {
      const typeData = totalsByType[type]!;
      typeData.avg_amount =
        typeData.order_count > 0 ? typeData.total_amount / typeData.order_count : 0;
    });

    const i18nContext = I18nContext.current();
    const lang = this.getCurrentLang();
    const revenue_per_period = orderTypes.map((type) => ({
      title: OrderTypeHelper.getDisplayName(type, i18nContext),
      points: labels.map((label) => ordersByType[type]?.[label] ?? 0),
    }));

    let totalOrders = 0;
    const reports = orderTypes.map((type) => {
      const typeData = totalsByType[type]!;
      totalOrders += typeData.order_count;

      return {
        title: OrderTypeHelper.getDisplayName(type, i18nContext),
        report_items: [
          {
            title: this.i18n.t('statistics.reports.total_number_of_orders', { lang }),
            item: { value: typeData.order_count },
          },
          {
            title: this.i18n.t('statistics.reports.total_amount_of_orders', { lang }),
            item: {
              currency: '₪',
              value: DateHelpers.roundToTwoDecimals(typeData.total_amount),
            },
          },
          {
            title: this.i18n.t('statistics.reports.average_amount_per_order', { lang }),
            item: {
              currency: '₪',
              value: DateHelpers.roundToTwoDecimals(typeData.avg_amount),
            },
          },
          {
            title: this.i18n.t('statistics.reports.total_paid', { lang }),
            item: {
              currency: '₪',
              value: DateHelpers.roundToTwoDecimals(typeData.total_paid),
            },
          },
          {
            title: this.i18n.t('statistics.reports.total_not_paid', { lang }),
            item: {
              currency: '₪',
              value: DateHelpers.roundToTwoDecimals(typeData.total_not_paid),
            },
          },
        ],
      };
    });

    return {
      chart_info: {
        labels,
        revenue_per_period,
      },
      date_range: {
        from: DateHelpers.formatLocalDateToISO(start, false),
        to: DateHelpers.formatLocalDateToISO(end, true),
      },
      report_info: {
        total_revenue_per_period: { revenue: totalOrders },
        reports,
      },
    };
  }

  async getOrdersBySourceOverTime(
    businessId: number,
    startDate: Date | null,
    endDate: Date | null
  ): Promise<OrdersBySourceResponse> {
    const [start, end] = this.normalizeDateRange(startDate, endDate);
    const periodType = TimePeriodHelper.getPeriodType(start, end);
    const dateFormatSql = TimePeriodHelper.getDateFormatSql('o', periodType);

    const rawResults = await this.prisma.$queryRawUnsafe<
      {
        period: string;
        order_id: number;
        order_added_by: number;
        order_total: number;
        total_paid: number;
      }[]
    >(
      `
      SELECT 
        ${dateFormatSql} as period,
        o.order_id,
        o.order_added_by,
        COALESCE(
          (SELECT SUM(oi.total_price)
           FROM bringit_order_items oi
           WHERE oi.order_id = o.order_id
             AND oi.is_deleted = false
             AND oi.is_canceled = false), 0
        ) + COALESCE(o.order_delivery_price, 0) + COALESCE(o.order_site_fee, 0)
        - COALESCE(o.order_bringit_coupon, 0) - COALESCE(o.order_business_coupon, 0) as order_total,
        COALESCE(
          (SELECT SUM(p.payment_price)
           FROM bringit_order_payments p
           WHERE p.order_id = o.order_id
             AND p.is_active = true
             AND p.cancellation_id IS NULL), 0
        ) as total_paid
      FROM bringit_orders o
      WHERE o.business_id = ?
        AND o.order_time >= ?
        AND o.order_time <= ?
        AND o.order_is_canceled = false
        AND EXISTS (
          SELECT 1 FROM bringit_order_items oi
          WHERE oi.order_id = o.order_id
          AND oi.is_deleted = false
          AND oi.is_canceled = false
        )
      ORDER BY period, o.order_added_by, o.order_id
    `,
      businessId,
      start,
      end
    );

    const labels = TimePeriodHelper.generateLabels(start, end, periodType);
    const orderSources = OrderSourceHelper.getValidSources();
    const ordersBySource: Record<string, Record<string, number>> = {};
    const totalsBySource: Record<
      string,
      {
        order_count: number;
        total_amount: number;
        avg_amount: number;
        total_paid: number;
        total_not_paid: number;
      }
    > = {};

    orderSources.forEach((source) => {
      ordersBySource[source] = {};
      labels.forEach((label) => {
        ordersBySource[source]![label] = 0;
      });
      totalsBySource[source] = {
        order_count: 0,
        total_amount: 0,
        avg_amount: 0,
        total_paid: 0,
        total_not_paid: 0,
      };
    });

    rawResults.forEach((row) => {
      const source = OrderSourceHelper.mapOrderSource(row.order_added_by);

      if (source && orderSources.includes(source)) {
        const periodLabel = TimePeriodHelper.formatLabel(row.period, periodType);
        const orderTotal = Number(row.order_total);
        const totalPaidRaw = Number(row.total_paid);

        // Count order in chart
        ordersBySource[source]![periodLabel] = (ordersBySource[source]![periodLabel] ?? 0) + 1;

        const sourceData = totalsBySource[source];
        if (sourceData) {
          sourceData.order_count += 1;
          sourceData.total_amount += orderTotal;

          // Normalize paid/unpaid so that paid_amount + unpaid_amount = order_total
          const paidAmount = Math.min(totalPaidRaw, orderTotal);
          const unpaidAmount = Math.max(orderTotal - totalPaidRaw, 0);

          sourceData.total_paid += paidAmount;
          sourceData.total_not_paid += unpaidAmount;
        }
      }
    });

    orderSources.forEach((source) => {
      const sourceData = totalsBySource[source]!;
      sourceData.avg_amount =
        sourceData.order_count > 0 ? sourceData.total_amount / sourceData.order_count : 0;
    });

    const i18nContext = I18nContext.current();
    const lang = this.getCurrentLang();
    const revenue_per_period = orderSources.map((source) => ({
      title: OrderSourceHelper.getDisplayName(source, i18nContext),
      points: labels.map((label) => ordersBySource[source]?.[label] ?? 0),
    }));

    let totalOrders = 0;
    const reports = orderSources.map((source) => {
      const sourceData = totalsBySource[source]!;
      totalOrders += sourceData.order_count;

      return {
        title: OrderSourceHelper.getDisplayName(source, i18nContext),
        report_items: [
          {
            title: this.i18n.t('statistics.reports.total_number_of_orders', { lang }),
            item: { value: sourceData.order_count },
          },
          {
            title: this.i18n.t('statistics.reports.total_amount_of_orders', { lang }),
            item: {
              currency: '₪',
              value: DateHelpers.roundToTwoDecimals(sourceData.total_amount),
            },
          },
          {
            title: this.i18n.t('statistics.reports.average_amount_per_order', { lang }),
            item: {
              currency: '₪',
              value: DateHelpers.roundToTwoDecimals(sourceData.avg_amount),
            },
          },
          {
            title: this.i18n.t('statistics.reports.total_paid', { lang }),
            item: {
              currency: '₪',
              value: DateHelpers.roundToTwoDecimals(sourceData.total_paid),
            },
          },
          {
            title: this.i18n.t('statistics.reports.total_not_paid', { lang }),
            item: {
              currency: '₪',
              value: DateHelpers.roundToTwoDecimals(sourceData.total_not_paid),
            },
          },
        ],
      };
    });

    return {
      chart_info: {
        labels,
        revenue_per_period,
      },
      date_range: {
        from: DateHelpers.formatLocalDateToISO(start, false),
        to: DateHelpers.formatLocalDateToISO(end, true),
      },
      report_info: {
        total_revenue_per_period: { revenue: totalOrders },
        reports,
      },
    };
  }
}
