//test comment
import {
    BadRequestException,
    forwardRef,
    Inject,
    Injectable,
    Logger,
    NotFoundException,
} from '@nestjs/common';
import Stripe from 'stripe';
import { CreateProductDto } from './dtos';
import { ConfigService } from '@nestjs/config';
import { DatabaseService } from 'src/database/database.service';
import { UserDocument, UserSubscriptionDocument } from 'src/users/user.schema';
import {
    SubscriptionFeature,
    SubscriptionPlanEnum,
    WebhookEvents,
} from './utils/subscription-plans';
import { MergeType } from 'mongoose';
import { SubscriptionPlanDocument } from 'src/subscription/subscription.schema';
import { Types } from 'mongoose';
import { FlattenMaps } from 'mongoose';
import { AuthService } from 'src/auth/auth.service';
import { SubscriptionService } from 'src/subscription/subscription.service';
import { SubscriptionUtilService } from 'src/subscription/Subscription.util.service';
import { TitleMonthCronService } from 'src/schedular/generate.titles.schedular';
@Injectable()
export class StripeService {
    private readonly stripe: Stripe;
    private readonly logger = new Logger(StripeService.name);
    private readonly defaultCurrency: string;
    private readonly webhookSecret: string;
    private readonly successUrl: string;
    private readonly cancelUrl: string;

    constructor(
        private readonly authService: AuthService,
        private readonly subscriptionService: SubscriptionUtilService,
        private readonly configService: ConfigService,
        private readonly databaseService: DatabaseService,
        private readonly titleMonthCronService: TitleMonthCronService,
    ) {
        const apiKey = this.configService.get<string>('STRIPE_API_KEY');
        const webHookSecret = this.configService.get<string>(
            'STRIPE_WEBHOOK_SECRET',
        );
        if (!apiKey || !webHookSecret) {
            throw new Error('STRIPE_API_KEY is not set in configuration');
        }

        this.stripe = new Stripe(apiKey, {
            apiVersion: '2025-05-28.basil',
        });

        this.defaultCurrency = this.configService.getOrThrow<string>(
            'STRIPE_DEFAULT_CURRENCY',
            { infer: true },
        );

        this.webhookSecret = this.configService.getOrThrow<string>(
            'STRIPE_WEBHOOK_SECRET',
            { infer: true },
        );
        this.successUrl = this.configService.getOrThrow<string>(
            'STRIPE_CHECKOUT_SUCCESS_URL',
            { infer: true },
        );
        this.cancelUrl = this.configService.getOrThrow<string>(
            'STRIPE_CHECKOUT_CANCEL_URL',
            { infer: true },
        );
    }

    private async createCustomer(user: UserDocument): Promise<string> {
        const newCustomer = await this.stripe.customers.create({
            email: user.email,
            name: `${user.firstName} ${user.lastName}`,
            metadata: { signup_date: new Date().toISOString() },
        });

        await this.databaseService.repositories.userModel.findByIdAndUpdate(
            user._id,
            { stripeCustomerId: newCustomer.id },
        );

        return newCustomer.id;
    }

    async createProduct(
        data: CreateProductDto,
    ): Promise<{ product: Stripe.Product; price: Stripe.Price }> {
        const { name, unitAmount, interval } = data;

        const product = await this.stripe.products.create({
            name,
        });

        const price = await this.stripe.prices.create({
            product: product.id,
            unit_amount: unitAmount * 100,
            currency: this.defaultCurrency,
            recurring: {
                interval,
            },
        });

        return { product, price };
    }

    async createPaymentLink(
        planId: string,
        isAutoRenew: boolean,
        user: UserDocument,
    ): Promise<{ id?: string; url?: string }> {
        console.log(user, 'users');
        const planExist =
            await this.databaseService.repositories.subscriptionPlanModel
                .findById(planId)
                .select('+stripePlanId')
                .lean();

        if (!planExist) {
            throw new NotFoundException('Plan not found');
        }

        if (user?.subscription?.isSubscriptionActive) {
            throw new BadRequestException('Subscription is already active');
        }
        let previousPlan: SubscriptionPlanDocument;
        if (user.subscription.subscriptionPlanId)
            previousPlan =
                await this.databaseService.repositories.subscriptionPlanModel.findById(
                    user.subscription.subscriptionPlanId,
                );
        console.log(previousPlan, 'ancn');

        if (planExist.planName === SubscriptionPlanEnum.FREE) {
            if (previousPlan && user.subscription.hasUsedFreePlan) null;
            // throw new BadRequestException('Alareay avail free version');
            console.log('i am executing ');
            const now = new Date();
            const oneMonthLater = new Date();
            oneMonthLater.setMonth(now.getMonth() + 1);
            const business =
                await this.databaseService.repositories.businessModel.findById(
                    user.businessId,
                );

            const updatedUser =
                await this.databaseService.repositories.userModel
                    .findByIdAndUpdate(
                        user._id,
                        {
                            $set: {
                                'subscription.isSubscriptionActive': true,
                                'subscription.subscriptionPlanId':
                                    planExist._id,
                                'subscription.totalBlogsCredits':
                                    planExist.features[
                                        SubscriptionFeature
                                            .BLOG_CREDITS_PER_MONTH
                                    ] ?? 1,
                                'subscription.blogPostCountPerWeek':
                                    planExist.features[
                                        SubscriptionFeature.BLOG_POST_COUNT
                                    ] ?? 1,
                                'subscription.blogCreditsUsed': 0,
                                'subscription.hasUsedFreePlan': true,
                                'subscription.subscriptionStartDate': now,
                                'subscription.subscriptionEndDate':
                                    oneMonthLater,
                            },
                        },
                        { new: true },
                    )
                    .lean(); // 👈 plain JS object instead of Mongoose doc
            if (previousPlan) {
                await this.titleMonthCronService.resumeSubscription(
                    updatedUser._id.toString(),
                );
            }
            Object.defineProperty(updatedUser, 'provider', {
                value: business?.blogIntegration?.provider ?? null,
                enumerable: true,
            });
            // const res = {
            //     ...updatedUser,
            //     provider: business?.blogIntegration?.provider ?? null,
            // };
            return updatedUser;
        }

        let customerId: string;

        if (user.stripeCustomerId) {
            customerId = user.stripeCustomerId;
        } else {
            customerId = await this.createCustomer(user);
        }

        return this.stripeSession(planExist, customerId, isAutoRenew);
    }

    async checkStripeSession(sessionId: string) {
        const session = await this.stripe.checkout.sessions.retrieve(sessionId);

        const paid = session.payment_status === 'paid';

        return paid;
    }

    async stripeSession(
        plan: FlattenMaps<SubscriptionPlanDocument>,
        customerId: string,
        isAutoRenew: boolean = true,
    ) {
        const session = await this.stripe.checkout.sessions.create({
            mode: 'subscription',
            payment_method_types: ['card', 'us_bank_account', 'amazon_pay'],
            customer: customerId,
            line_items: [
                {
                    price: plan.stripePlanId,
                    quantity: 1,
                },
            ],
            subscription_data: {
                metadata: {
                    planId: plan._id.toString(),
                    autoRenew: isAutoRenew.toString(),
                },
            },
            success_url: this.successUrl + '?session_id={CHECKOUT_SESSION_ID}',
            cancel_url: this.cancelUrl,
        });

        const stripeSession = {
            id: session.id,
            url: session.url || '',
        };

        return stripeSession;
    }

    async updatePaymentLink(
        planId: string,
        isAutoRenew: boolean,
        user: MergeType<
            UserDocument,
            {
                subscription: UserSubscriptionDocument;
            }
        >,
    ) {
        const currentPlan = user?.subscription?.subscriptionPlanId || null;
        if (!currentPlan) {
            throw new BadRequestException('User does not have any plan');
        }

        const planExist =
            await this.databaseService.repositories.subscriptionPlanModel
                .findById(planId)
                .select('+stripePlanId')
                .lean();

        if (!planExist) {
            throw new NotFoundException('Plan not found');
        }

        if (currentPlan.planName === planExist.planName) {
            throw new BadRequestException('You are already on the same plan');
        }

        if (currentPlan.unitAmount > planExist.unitAmount) {
            throw new BadRequestException('You cannot downgrade your plan');
        }
        if (currentPlan.planName === SubscriptionPlanEnum.FREE) {
            let customerId: string;

            if (user.stripeCustomerId) {
                customerId = user.stripeCustomerId;
            } else {
                customerId = await this.createCustomer(
                    user as unknown as UserDocument,
                );
            }
            return this.stripeSession(planExist, customerId, isAutoRenew);
        }

        if (user.subscription.cancellationRequested) {
            throw new BadRequestException(
                'Please renew current plan to upgrade',
            );
        }

        await this.stripe.subscriptions.update(user.stripeSubscriptionId, {
            metadata: {
                planId: planExist._id.toString(),
                autoRenew: isAutoRenew.toString(),
            },
            items: [
                {
                    id: await this.getSubscriptionItemId(
                        user.stripeSubscriptionId,
                    ),
                    price: planExist.stripePlanId,
                },
            ],
            proration_behavior: 'always_invoice',
        });

        return {};
    }

    private async getSubscriptionItemId(
        subscriptionId: string,
    ): Promise<string> {
        const subscription =
            await this.stripe.subscriptions.retrieve(subscriptionId);
        if (!subscription.items || subscription.items.data.length === 0) {
            throw new BadRequestException('No subscription items found.');
        }
        return subscription.items.data[0].id;
    }

    async cancelSubscription(   
        planId: string,
        subscriptionId: string,
    ): Promise<Stripe.Subscription> {
        // const { subscriptionId } = data;

        // if (type === 'immediate') {
        //     return await this.stripe.subscriptions.cancel(subscriptionId, {
        //         // prorate: true,
        //     });
        // } else {
        return await this.stripe.subscriptions.update(subscriptionId, {
            metadata: {
                planId: planId.toString(),
                autoRenew: 'false',
            },
            cancel_at_period_end: true,
        });
        // }
    }

    async renewSubscription(
        planId: string,
        subscriptionId: string,
    ): Promise<Stripe.Subscription> {
        return await this.stripe.subscriptions.update(subscriptionId, {
            metadata: {
                planId: planId.toString(),
                autoRenew: 'true',
            },
            cancel_at_period_end: false,
        });
    }

    async createBillingPortalSession(
        userId: string,
    ): Promise<{ id: string; url: string }> {
        const user = await this.databaseService.repositories.userModel
            .findById(userId)
            .select('_id stripeCustomerId subscription stripeSubscriptionId')
            .populate<{
                subscription: UserSubscriptionDocument;
            }>({ model: 'SubscriptionPlan', path: 'subscription.subscriptionPlanId', strictPopulate: false });

        if (
            (!user.stripeCustomerId && !user.stripeSubscriptionId) ||
            user?.subscription?.subscriptionPlanId?.planName ===
                SubscriptionPlanEnum.FREE
        ) {
            throw new BadRequestException('User does not have stripe account');
        }

        const session = await this.stripe.billingPortal.sessions.create({
            customer: user.stripeCustomerId,
            return_url: `http://localhost:5173/settings`,
        });

        const billingPortalSession = {
            id: session.id,
            url: session.url,
        };
        return billingPortalSession;
    }

    async handleStripeWebhook(rawBody: Buffer, signature: string) {
        if (!signature || !rawBody) {
            console.error('Missing signature or raw body');
            return;
        }
        try {
            const event = await this.stripe.webhooks.constructEventAsync(
                rawBody,
                signature,
                this.webhookSecret,
            );

            this.logger.log(`Processing webhook: ${event.type}`);

            switch (event.type) {
                case WebhookEvents.SUBSCRIPTION_CREATED:
                case WebhookEvents.SUBSCRIPTION_UPDATED:
                    await this.handleSubscriptionChange(
                        event.data.object as Stripe.Subscription,
                    );
                    break;
                case WebhookEvents.SUBSCRIPTION_DELETED:
                    await this.handleSubscriptionDeletion(
                        event.data.object as Stripe.Subscription,
                    );
                    break;
                default:
                    this.logger.log(`Unhandled event type: ${event.type}`);
            }
        } catch (err) {
            console.error('WEBHOOK FAILED', err);
        }
    }

    private async handleSubscriptionChange(subscription: Stripe.Subscription) {
        const { id: subscriptionId, customer, metadata, status } = subscription;

        const planId = metadata?.planId;
        if (!planId) {
            this.logger.warn(
                `Missing planId in subscription metadata: ${subscriptionId}`,
            );
            return;
        }

        // console.log('subscription', JSON.stringify(subscription, null, 2));

        const autoRenew = metadata.autoRenew?.toLowerCase() === 'true';
        if (!autoRenew && !subscription.cancel_at_period_end) {
            await this.stripe.subscriptions.update(subscriptionId, {
                cancel_at_period_end: true,
            });
            this.logger.log(
                `Disabled auto-renew for subscription: ${subscriptionId}`,
            );
        }
        let blogPostCreditCount, blogPostCountPerWeek;

        // Fetch plan to extract blog credits
        const plan =
            await this.databaseService.repositories.subscriptionPlanModel.findById(
                planId,
            );
        if (plan.features instanceof Map) {
            blogPostCreditCount = plan.features.get(
                SubscriptionFeature.BLOG_CREDITS_PER_MONTH,
            );
            blogPostCountPerWeek = plan.features.get(
                SubscriptionFeature.BLOG_POST_COUNT,
            );
            // plan.features[SubscriptionFeature.BLOG_POST_COUNT] ?? 0;
        }

        const currentStartDate =
            subscription.items?.data[0]?.current_period_start || null;
        const user = await this.databaseService.repositories.userModel.findOne({
            stripeCustomerId: customer,
        });
        const previousPlanId =
            user?.subscription?.subscriptionPlanId?.toString();
        const newPlanId = planId.toString();
        const wasSubscribedBefore = !!user?.subscription?.subscriptionPlanId;

        const isNewSubscription = !wasSubscribedBefore && status === 'active';

        const isUpgrading = wasSubscribedBefore && previousPlanId !== newPlanId;
        const updatePayload: Record<string, any> = {
            stripeSubscriptionId: subscriptionId,
            'subscription.subscriptionPlanId': new Types.ObjectId(planId),
            'subscription.isSubscriptionActive': status === 'active',
            'subscription.subscriptionStartDate': currentStartDate
                ? new Date(currentStartDate * 1000)
                : null,
        };

        if (isNewSubscription || isUpgrading) {
            // reset credits only when new plan starts or upgrade happens
            updatePayload['subscription.totalBlogsCredits'] =
                blogPostCreditCount;
            updatePayload['subscription.blogPostCountPerWeek'] =
                blogPostCountPerWeek;
            updatePayload['subscription.blogCreditsUsed'] = 0;
        }

        if (!autoRenew) {
            updatePayload['subscription.cancellationRequested'] = true;
            updatePayload['subscription.subscriptionEndDate'] =
                subscription.cancel_at
                    ? new Date(subscription.cancel_at * 1000)
                    : null;
        }

        const updatedUser =
            await this.databaseService.repositories.userModel.findOneAndUpdate(
                { stripeCustomerId: customer },
                { $set: updatePayload },
                { new: true },
            );

        // const isUpgrading = !!user?.subscription?.isSubscriptionActive;

        const isNowActive = updatedUser?.subscription?.isSubscriptionActive;

        const isCancellation =
            status === 'canceled' || subscription.cancel_at_period_end;

        console.log(
            wasSubscribedBefore,
            'isbefore',
            isUpgrading,
            'isUpgerading',
            status,
            'status',
            metadata,
            'metadata',
        );
        if (wasSubscribedBefore && isNowActive) {
            console.log('i am runing');

            // Resubscribe → resume scheduling
            const business =
                await this.databaseService.repositories.businessModel.findById(
                    updatedUser.businessId,
                );
            isUpgrading &&
                (await this.titleMonthCronService.generate1MonthTitleAnd1WeekBlogs(
                    business,
                ));
            if (!isUpgrading) {
                // const business =
                //     await this.titleMonthCronService.adjustAndUpdateBlogScheduleForUser(
                //         user._id.toString(),
                //     );

                await this.titleMonthCronService.resumeSubscription(
                    user._id.toString(),
                );
            }
        }
    }

    private async handleSubscriptionDeletion(
        subscription: Stripe.Subscription,
    ) {
        const { customer } = subscription;

        const user =
            await this.databaseService.repositories.userModel.findOneAndUpdate(
                { stripeCustomerId: customer },
                {
                    $set: {
                        'subscription.isSubscriptionActive': false,
                        // 'subscription.subscriptionPlanId': null,
                        'subscription.cancellationRequested': false,
                        'subscription.subscriptionStartDate': null,
                        'subscription.subscriptionEndDate': null,
                        stripeSubscriptionId: null,
                    },
                },
                { new: true },
            );
        await this.subscriptionService.handleSubscriptionExpiry(user._id);
        // await this.authService.generateSessionForLoginUser(
        //     user,
        //     user.isOnboarded,
        // );
    }

    async getPrices(): Promise<Stripe.Price[]> {
        const stripePrices = await this.stripe.prices.list({
            active: true,
            type: 'recurring',
            expand: ['data.product'],
        });
        return stripePrices.data;
    }

    async getProducts(): Promise<Stripe.Product[]> {
        const productsList = await this.stripe.products.list();
        return productsList.data;
    }

    async getCustomers(): Promise<Stripe.Customer[]> {
        const customersList = await this.stripe.customers.list({
            limit: 100,
        });
        return customersList.data;
    }

    // private async handleSuccessfulPayment(event: Stripe.Event): Promise<void> {
    //     const subscription = event.data.object as Stripe.Subscription;

    //     if (subscription.trial_end) {
    //         const paymentMethodId = subscription.default_payment_method;
    //         if (paymentMethodId && typeof paymentMethodId === 'string') {
    //             const paymentMethod =
    //                 await this.stripe.paymentMethods.retrieve(paymentMethodId);
    //             if (paymentMethod.card) {
    //                 const fingerprint = paymentMethod.card.fingerprint;

    //                 const isUsed =
    //                     await this.checkIfFingerprintUsed(fingerprint);
    //                 if (isUsed) {
    //                     await this.stripe.subscriptions.update(
    //                         subscription.id,
    //                         {
    //                             trial_end: 'now',
    //                         },
    //                     );
    //                     console.log(
    //                         `Trial ended for subscription ${subscription.id} due to reused card fingerprint.`,
    //                     );
    //                 } else {
    //                     await this.recordFingerprint(fingerprint);
    //                     console.log(
    //                         `New fingerprint recorded for subscription ${subscription.id}.`,
    //                     );
    //                 }
    //             }
    //         }
    //     }
    // }

    // private async handleSubscriptionCancelled(
    //     subscription: Stripe.Subscription,
    // ) {
    //     this.logger.log(
    //         `↪️ Subscription cancelled: ${subscription.id}, status: ${subscription.status}`,
    //     );
    // }

    // async checkIfFingerprintUsed(fingerprint: string): Promise<boolean> {
    //     const existingFingerprint =
    //         await this.database.findFingerprint(fingerprint);
    //     return !!existingFingerprint;
    // }

    // async recordFingerprint(fingerprint: string): Promise<void> {
    //     await this.database.saveFingerprint(fingerprint);
    // }
}
