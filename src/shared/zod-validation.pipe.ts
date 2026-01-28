import { BadRequestException, Injectable, PipeTransform } from '@nestjs/common';
import type { ZodTypeAny } from 'zod';

export interface ZodValidationOptions<T extends ZodTypeAny> {
  schema: T;
  passthrough?: boolean; // if true, unknown keys are kept (default: false)
}

@Injectable()
export class ZodValidationPipe<T extends ZodTypeAny> implements PipeTransform {
  constructor(private readonly opts: ZodValidationOptions<T>) {}

  transform(value: unknown) {
    if (typeof value === 'string') {
      try {
        value = JSON.parse(value);
      } catch {
        throw new BadRequestException('Invalid JSON in request body');
      }
    }

    const parsed = this.opts.schema.safeParse(value);
    if (!parsed.success) {
      const details = parsed.error.issues
        .map((i) => {
          const path = i.path.length > 0 ? i.path.join('.') : 'root';
          return `${path}: ${i.message}`;
        })
        .join('; ');
      throw new BadRequestException(`Validation failed: ${details}`);
    }
    return parsed.data;
  }
}
