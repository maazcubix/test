import { Module } from '@nestjs/common';
import { TitleMonthCronService } from './generate.titles.schedular';
import { BlogCronService } from './generate.blog.schedular';
import { PublishCronService } from './publish.blogs.schedular';
import { ScheduleModule } from '@nestjs/schedule';
import { SchedulerUtils } from './utils.schedular';
import { SubscriptionCronService } from './plan.check.schedular';
import { SubscriptionModule } from 'src/subscription/subscription.module';
import { AuthModule } from 'src/auth/auth.module';

@Module({
    imports: [ScheduleModule.forRoot(),SubscriptionModule,AuthModule],
    providers: [
        TitleMonthCronService,
        BlogCronService,
        PublishCronService,
        SchedulerUtils,
        SubscriptionCronService,
    ],
    exports: [TitleMonthCronService],
})
export class SchedularModule {}
