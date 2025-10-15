import {
    BadRequestException,
    forwardRef,
    Inject,
    Injectable,
    NotFoundException,
} from '@nestjs/common';
import { DatabaseService } from 'src/database/database.service';
import { JwtUser } from 'src/json-web-token/types/jwt-user.type';
import { StripeService } from 'src/stripe/stripe.service';
import { SubscriptionPlanEnum } from 'src/stripe/utils/subscription-plans';
import { UserSubscriptionDocument } from 'src/users/user.schema';
import Stripe from 'stripe';
import { CreateSubscriptionDto, UpgradeSubscriptionDto } from './dtos';
import { Types } from 'mongoose';
import { BlogPublishStatus } from 'src/common/enums/blogPublishedStatus.enum';

@Injectable()
export class SubscriptionService {
    constructor(
        private readonly databaseService: DatabaseService,
        private readonly stripeService: StripeService,
    ) {}

    async getSubscriptions(jwtUser: JwtUser) {
        const user = await this.databaseService.repositories.userModel
            .findById(jwtUser._id)
            .exec();

        const allPlans =
            await this.databaseService.repositories.subscriptionPlanModel
                .find({})
                .exec();

        return allPlans.map((plan) => {
            const planId = plan._id;
            const userSub = user.subscription;

            const isCurrentPlan =
                !!userSub?.subscriptionPlanId &&
                userSub.isSubscriptionActive &&
                userSub.subscriptionPlanId.equals(planId);

            const isCancelRequested = isCurrentPlan
                ? !!userSub.cancellationRequested
                : false;

            const subscriptionEndDate = isCurrentPlan
                ? userSub.subscriptionEndDate || null
                : null;

            const subscriptionStartDate = isCurrentPlan
                ? userSub.subscriptionStartDate || null
                : null;

            const features = Object.fromEntries(plan.features);
            return {
                ...plan.toObject(),
                features,
                isCurrentPlan,
                isCancelRequested,
                subscriptionStartDate,
                subscriptionEndDate,
            };
        });
    }

    async createSubscription(data: CreateSubscriptionDto, jwtUser: JwtUser) {
        const { isAutoRenew, planId } = data;
        const user = await this.databaseService.repositories.userModel
            .findById(jwtUser._id)
            .select(
                '_id email firstName lastName stripeCustomerId subscription businessId',
            );

        return await this.stripeService.createPaymentLink(
            planId,
            isAutoRenew,
            user,
        );
    }

    async upgradeSubscriptionPlan(
        data: UpgradeSubscriptionDto,
        jwtUser: JwtUser,
    ) {
        const { isAutoRenew, planId } = data;

        const user = await this.databaseService.repositories.userModel
            .findById(jwtUser._id)
            .select(
                '_id email firstName lastName stripeCustomerId subscription stripeSubscriptionId',
            )
            .populate<{
                subscription: UserSubscriptionDocument;
            }>({
                strictPopulate: false,
                path: 'subscription.subscriptionPlanId',
                model: 'SubscriptionPlan',
            });

        return await this.stripeService.updatePaymentLink(
            planId,
            isAutoRenew,
            user,
        );
    }

    async toggleSubscription(jwtUser: JwtUser) {
        const user = await this.databaseService.repositories.userModel
            .findById(jwtUser._id)
            .select('_id stripeCustomerId subscription stripeSubscriptionId')
            .populate<{
                subscription: UserSubscriptionDocument;
            }>({
                strictPopulate: false,
                path: 'subscription.subscriptionPlanId',
                model: 'SubscriptionPlan',
            });

        if (
            user.subscription.subscriptionPlanId.planName ===
            SubscriptionPlanEnum.FREE
        ) {
            throw new BadRequestException(
                'Cannot cancel/renew free tier subscription',
            );
        }

        if (
            !user?.subscription?.isSubscriptionActive ||
            !user?.subscription?.subscriptionPlanId ||
            !user.stripeSubscriptionId
        ) {
            throw new NotFoundException('User has no active subscription');
        }

        let subscription: Stripe.Subscription;

        if (!user.subscription.cancellationRequested) {
            subscription = await this.stripeService.cancelSubscription(
                user?.subscription?.subscriptionPlanId._id.toString(),
                user.stripeSubscriptionId,
            );

            await this.databaseService.repositories.userModel.updateOne(
                { _id: user._id },
                {
                    $set: {
                        'subscription.cancellationRequested': true,
                        'subscription.subscriptionEndDate':
                            subscription.cancel_at
                                ? new Date(subscription.cancel_at * 1000)
                                : null,
                    },
                },
            );
        } else {
            subscription = await this.stripeService.renewSubscription(
                user?.subscription?.subscriptionPlanId._id.toString(),
                user.stripeSubscriptionId,
            );

            await this.databaseService.repositories.userModel.updateOne(
                { _id: user._id },
                {
                    $set: {
                        'subscription.cancellationRequested': false,
                        'subscription.subscriptionEndDate': null,
                    },
                },
            );
        }

        return {
            message: !user.subscription.cancellationRequested
                ? 'Subscription cancellation requested successfully.'
                : 'Subscription renewed successfully.',
        };
    }
}
