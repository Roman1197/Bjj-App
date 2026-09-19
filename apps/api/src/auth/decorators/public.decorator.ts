import { SetMetadata } from '@nestjs/common';

export const IS_PUBLIC_KEY = 'isPublic';

/** Opt an endpoint out of the globally applied JwtAuthGuard. Use sparingly and audibly. */
export const Public = () => SetMetadata(IS_PUBLIC_KEY, true);
