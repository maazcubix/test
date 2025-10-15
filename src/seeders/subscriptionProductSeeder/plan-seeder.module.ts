import { Module } from '@nestjs/common';
import { PlanSeederService } from './plan-seeder.service';
import { StripeService } from 'src/stripe/stripe.service';

@Module({
    providers: [PlanSeederService, StripeService],
    exports: [PlanSeederService],
})
export class PlanSeederModule {}
