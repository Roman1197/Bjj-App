import { Module } from '@nestjs/common';
import { PlansService } from './plans.service';
import { PlansController, TrainingDrillsController } from './training.controller';
import { TrainingDrillsService } from './training-drills.service';

@Module({
  controllers: [TrainingDrillsController, PlansController],
  providers: [TrainingDrillsService, PlansService],
  exports: [TrainingDrillsService, PlansService],
})
export class TrainingModule {}
