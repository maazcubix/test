import { Cron, CronExpression } from '@nestjs/schedule';
import { Injectable, Logger } from '@nestjs/common';
import { DatabaseService } from 'src/database/database.service';
import { SubscriptionUtilService } from 'src/subscription/Subscription.util.service';
import { User } from 'src/users/user.schema';
import { AuthService } from 'src/auth/auth.service';

@Injectable()
export class SubscriptionCronService {
    private readonly logger = new Logger(SubscriptionCronService.name);

    constructor(
        private readonly databaseService: DatabaseService,
        private readonly subscriptionService: SubscriptionUtilService,
        private readonly authService: AuthService,
    ) {}

    @Cron(CronExpression.EVERY_DAY_AT_MIDNIGHT) // Run once per day at midnight
    async handleExpiredSubscriptions() {
        this.logger.log('Running subscription expiry job...');

        // find users with expired active subscriptions
        const expiredUsers =
            await this.databaseService.repositories.userModel.find({
                'subscription.isSubscriptionActive': true,
                'subscription.subscriptionEndDate': { $lte: new Date() },
            });

        if (expiredUsers.length === 0) {
            this.logger.log('No expired subscriptions found.');
            return;
        }

        this.logger.log(`Found ${expiredUsers.length} expired subscriptions.`);

        // update all expired subscriptions
        await Promise.all(
            expiredUsers.map(async (user) => {
                await this.databaseService.repositories.userModel.findByIdAndUpdate(
                    user._id,
                    {
                        $set: {
                            'subscription.isSubscriptionActive': false,
                            // 'subscription.subscriptionPlanId': null,
                            'subscription.cancellationRequested': false,
                            'subscription.subscriptionStartDate': null,
                            'subscription.subscriptionEndDate': null,
                            'subscription.blogCreditsUsed': 0, // optional reset
                            //   stripeSubscriptionId: null,
                        },
                    },
                    { new: true },
                ),
                    await this.subscriptionService.handleSubscriptionExpiry(
                        user._id,
                    );
                await this.authService.generateSessionForLoginUser(
                    user,
                    user.isOnboarded,
                );

                this.logger.log(`Deactivated ${user._id} subscriptions.`);
            }),
        );
    }
}
