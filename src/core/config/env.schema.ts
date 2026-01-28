import { ENV, LOG_LEVELS } from '@core/enum/env';
import { z } from 'zod';

export const EnvSchema = z.object({
  NODE_ENV: z.enum(ENV).default('dev'),
  PORT: z.coerce.number().int().min(1).max(65535).default(3000),
  LOG_LEVEL: z.enum(LOG_LEVELS).default('debug'),
  LOG_FILE_PATH: z.string().min(1).optional(),
  DATABASE_URL: z.url().min(1),
  FALLBACK_LANGUAGE: z.string().min(1).default('en'),
});

export type EnvVars = z.infer<typeof EnvSchema>;

export function validateEnv(env: Record<string, unknown>): EnvVars {
  const parsed = EnvSchema.safeParse(env);
  if (!parsed.success) {
    const message = parsed.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`).join('; ');
    throw new Error(`Invalid environment variables: ${message}`);
  }
  return parsed.data;
}
