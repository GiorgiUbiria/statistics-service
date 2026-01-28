import { z } from 'zod';

export const StatisticsTrendItemSchema = z.object({
  title: z.string(),
  current: z.number(),
  previous: z.number(),
  percentage_ratio: z.number(),
  currency: z.string().optional(),
});

export type StatisticsTrendItem = z.infer<typeof StatisticsTrendItemSchema>;

export const StatisticsTrendsResponseSchema = z.object({
  statistics_and_trends: z.array(StatisticsTrendItemSchema),
});

export type StatisticsTrendsResponse = z.infer<typeof StatisticsTrendsResponseSchema>;
