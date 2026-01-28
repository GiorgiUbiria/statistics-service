import { z } from 'zod';

export const ALLOWED_PAGE_SIZES = [10, 25, 50, 100] as const;

export const MenuBreakdownRequestSchema = z.object({
  business_id: z.coerce.number().int().positive(),
  start_date: z.coerce.date().optional().nullable(),
  end_date: z.coerce.date().optional().nullable(),
  page: z.coerce.number().int().positive().default(1),
  page_size: z.coerce
    .number()
    .int()
    .positive()
    .refine((val) => ALLOWED_PAGE_SIZES.includes(val as (typeof ALLOWED_PAGE_SIZES)[number]), {
      message: `page_size must be one of: ${ALLOWED_PAGE_SIZES.join(', ')}`,
    })
    .default(10),
});

export type MenuBreakdownRequest = z.infer<typeof MenuBreakdownRequestSchema>;

export const MenuBreakdownResponseSchema = z.object({
  total_meals_sold: z.number(),
  meals_of_sales: z.array(
    z.object({
      title: z.string(),
      pos_sales: z.number(),
      web_sales: z.number(),
      apps_sales: z.number(),
      mishloha_sales: z.number(),
      wolt_sales: z.number(),
      digital_menu_sales: z.number(),
      total_sales: z.number(),
      total_sales_percentage_ratio: z.number(),
    })
  ),
  pagination: z.object({
    current_page: z.number(),
    page_size: z.number(),
    total_pages: z.number(),
    total_items: z.number(),
  }),
});

export type MenuBreakdownResponse = z.infer<typeof MenuBreakdownResponseSchema>;

export const ALLOWED_SORT_COLUMNS = [
  'meal-name',
  'sold-from-pos',
  'sold-from-web',
  'sold-from-apps',
  'sold-from-mishloha',
  'sold-from-wolt',
  'sold-from-digital-menu',
  'total-number',
  'ratio-of-total-sales',
] as const;

export const ALLOWED_SORT_DIRECTIONS = ['asc', 'desc'] as const;

export const MenuBreakdownPostRequestSchema = z.object({
  business_id: z.coerce.number().int().positive(),
  start_date: z.coerce.date().optional().nullable(),
  end_date: z.coerce.date().optional().nullable(),
  page: z.coerce.number().int().positive().default(1),
  page_size: z.coerce
    .number()
    .int()
    .positive()
    .refine((val) => ALLOWED_PAGE_SIZES.includes(val as (typeof ALLOWED_PAGE_SIZES)[number]), {
      message: `page_size must be one of: ${ALLOWED_PAGE_SIZES.join(', ')}`,
    })
    .default(10),
  product_type_id: z.coerce.number().int().positive().optional().nullable(),
  sort_by: z
    .enum(ALLOWED_SORT_COLUMNS as unknown as [string, ...string[]])
    .optional()
    .nullable()
    .default('meal-name'),
  sort_dir: z
    .enum(ALLOWED_SORT_DIRECTIONS as unknown as [string, ...string[]])
    .optional()
    .nullable()
    .default('asc'),
});

export type MenuBreakdownPostRequest = z.infer<typeof MenuBreakdownPostRequestSchema>;
