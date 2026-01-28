import { z } from 'zod';

export const RevenueOverTimeRequestSchema = z.object({
  business_id: z.coerce.number().int().positive(),
  start_date: z.coerce.date().optional().nullable(),
  end_date: z.coerce.date().optional().nullable(),
});

export type RevenueOverTimeRequest = z.infer<typeof RevenueOverTimeRequestSchema>;

export const RevenueOverTimeResponseSchema = z.object({
  chart_info: z.object({
    labels: z.array(z.string()),
    revenue_per_period: z.array(
      z.object({
        title: z.string(),
        currency: z.string().optional(),
        points: z.array(z.number()),
      })
    ),
  }),
  date_range: z.object({
    from: z.string(),
    to: z.string(),
  }),
  report_info: z.object({
    total_revenue_per_period: z.object({
      revenue: z.number(),
      currency: z.string().optional(),
    }),
    reports: z.array(
      z.object({
        title: z.string(),
        report_items: z.array(
          z.object({
            title: z.string(),
            item: z.object({
              currency: z.string().optional(),
              value: z.number(),
            }),
          })
        ),
      })
    ),
  }),
});

export type RevenueOverTimeResponse = z.infer<typeof RevenueOverTimeResponseSchema>;
