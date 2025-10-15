import { forwardRef, Module } from '@nestjs/common';
import { SubscriptionService } from './subscription.service';
import { SubscriptionController } from './subscription.controller';
import { StripeService } from 'src/stripe/stripe.service';
import { AuthModule } from 'src/auth/auth.module';
import { StripeModule } from 'src/stripe/stripe.module';
import { SubscriptionUtilService } from './Subscription.util.service';
import { SchedularModule } from 'src/schedular/schedular.module';

@Module({
    imports: [AuthModule, forwardRef(() => SchedularModule)],
    controllers: [SubscriptionController],
    providers: [SubscriptionService, SubscriptionUtilService, StripeService],
    exports: [SubscriptionUtilService],
})
export class SubscriptionModule {}
