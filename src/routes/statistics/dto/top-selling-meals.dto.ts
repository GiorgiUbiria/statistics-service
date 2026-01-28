import { z } from 'zod';

export const TopSellingMealsRequestSchema = z.object({
  business_id: z.coerce.number().int().positive(),
  start_date: z.coerce.date().optional().nullable(),
  end_date: z.coerce.date().optional().nullable(),
});

export type TopSellingMealsRequest = z.infer<typeof TopSellingMealsRequestSchema>;

export const MealItemSchema = z.object({
  image_url: z.string().nullable(),
  title: z.string(),
  sold: z.number(),
  icon: z.string().nullable(),
});

export type MealItem = z.infer<typeof MealItemSchema>;

export const TopSellingMealsResponseSchema = z.object({
  top_selling_meals: z.array(MealItemSchema),
  low_selling_meals: z.array(MealItemSchema),
});

export type TopSellingMealsResponse = z.infer<typeof TopSellingMealsResponseSchema>;
