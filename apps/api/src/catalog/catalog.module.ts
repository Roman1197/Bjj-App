import { Module } from '@nestjs/common';
import { PositionsController } from './positions.controller';
import { TechniquesController } from './techniques.controller';
import { TechniquesService } from './techniques.service';

@Module({
  controllers: [TechniquesController, PositionsController],
  providers: [TechniquesService],
  exports: [TechniquesService],
})
export class CatalogModule {}
