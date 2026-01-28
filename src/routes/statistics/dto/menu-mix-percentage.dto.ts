import { z } from 'zod';

export const MenuMixPercentageRequestSchema = z.object({
  business_id: z.coerce.number().int().positive(),
  start_date: z.coerce.date().optional().nullable(),
  end_date: z.coerce.date().optional().nullable(),
});

export type MenuMixPercentageRequest = z.infer<typeof MenuMixPercentageRequestSchema>;

export const MenuMixPercentageResponseSchema = z.object({
  chart_info: z.object({
    labels: z.array(z.string()),
    revenue_per_period: z.array(
      z.object({
        point: z.number(),
        total_sold: z.number(),
        total_items_sold: z.number(),
        currency: z.string().optional(),
      })
    ),
  }),
});

export type MenuMixPercentageResponse = z.infer<typeof MenuMixPercentageResponseSchema>;
