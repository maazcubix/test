import { DynamicModule, forwardRef, Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { StripeController } from './stripe.controller';
import { StripeService } from './stripe.service';
import { AuthModule } from 'src/auth/auth.module';
import { SubscriptionModule } from 'src/subscription/subscription.module';
import { TitleMonthCronService } from 'src/schedular/generate.titles.schedular';
import { SchedularModule } from 'src/schedular/schedular.module';

@Module({})
export class StripeModule {
    static forRootAsync(): DynamicModule {
        return {
            module: StripeModule,
            controllers: [StripeController],
            imports: [
                forwardRef(() => SubscriptionModule),
                ConfigModule.forRoot(),
                AuthModule,
                forwardRef(() => SchedularModule),
            ],
            providers: [
                StripeService,
                {
                    provide: 'STRIPE_API_KEY',
                    useFactory: async (configService: ConfigService) =>
                        configService.getOrThrow('STRIPE_API_KEY'),
                    inject: [ConfigService],
                },
            ],
            exports: [StripeService],
        };
    }
}
