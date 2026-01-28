import { z } from 'zod';

export const AveragePricePerCategoryRequestSchema = z.object({
  business_id: z.coerce.number().int().positive(),
  start_date: z.coerce.date().optional().nullable(),
  end_date: z.coerce.date().optional().nullable(),
});

export type AveragePricePerCategoryRequest = z.infer<typeof AveragePricePerCategoryRequestSchema>;

export const AveragePricePerCategoryResponseSchema = z.object({
  chart_info: z.object({
    labels: z.array(z.string()),
    revenue_per_period: z.array(
      z.object({
        point: z.number(),
        currency: z.string().optional(),
      })
    ),
  }),
});

export type AveragePricePerCategoryResponse = z.infer<typeof AveragePricePerCategoryResponseSchema>;
