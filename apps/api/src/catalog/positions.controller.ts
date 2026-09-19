import { Controller, Get } from '@nestjs/common';
import { Public } from '../auth/decorators/public.decorator';
import { PrismaService } from '../common/prisma/prisma.service';

@Controller('positions')
export class PositionsController {
  constructor(private readonly prisma: PrismaService) {}

  /** Static taxonomy — the app caches this for a day and builds its filter UI from it. */
  @Public()
  @Get()
  list() {
    return this.prisma.position.findMany({
      orderBy: [{ family: 'asc' }, { sortOrder: 'asc' }],
      select: { id: true, slug: true, name: true, family: true, description: true },
    });
  }
}
