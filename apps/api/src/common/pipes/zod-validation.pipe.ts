import { BadRequestException, Injectable, PipeTransform } from '@nestjs/common';
import type { ZodType } from 'zod';

/**
 * Validates a payload against a shared Zod schema and returns the *parsed* value,
 * so handlers receive coerced, defaulted, unknown-key-stripped data — never raw input.
 *
 *   @Body(new ZodBody(registerSchema)) body: RegisterInput
 */
@Injectable()
export class ZodBody<T> implements PipeTransform {
  constructor(private readonly schema: ZodType<T>) {}

  transform(value: unknown): T {
    const result = this.schema.safeParse(value);
    if (!result.success) {
      throw new BadRequestException({
        message: 'Validation failed',
        errors: result.error.issues.map((i) => ({
          path: i.path.join('.'),
          message: i.message,
        })),
      });
    }
    return result.data;
  }
}

/** Same thing for query strings / params — separate class only for readability at call sites. */
export class ZodQuery<T> extends ZodBody<T> {}
