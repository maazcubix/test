import { Injectable, Logger } from '@nestjs/common';
import { DatabaseService } from 'src/database/database.service';
import { StripeService } from 'src/stripe/stripe.service';
import { plansToSeed } from '../seeders-json/SubscriptionPlan';
import { SubscriptionFeature } from 'src/stripe/utils/subscription-plans';

@Injectable()
export class PlanSeederService {
    private readonly logger = new Logger(PlanSeederService.name);

    constructor(
        private readonly stripeService: StripeService,
        private readonly databaseService: DatabaseService,
    ) {}

    async run(): Promise<void> {
        for (const seedPlan of plansToSeed) {
            const { plan, dto, shouldCreateInStripe, features } = seedPlan;

            try {
                const existing =
                    await this.databaseService.repositories.subscriptionPlanModel
                        .findOne({ planName: plan })
                        .select('+stripePlanId');

                if (existing) {
                    const needsFeatureUpdate = this.checkFeatureUpdates(
                        existing,
                        features,
                    );

                    if (needsFeatureUpdate) {
                        existing.features = features;
                        await existing.save();
                        this.logger.log(`Updated features for ${plan} plan`);
                    }
                }

                let stripePlanId: string | null = null;
                if (shouldCreateInStripe) {
                    if (existing?.stripePlanId) {
                        stripePlanId = existing.stripePlanId;
                    } else {
                        const created =
                            await this.stripeService.createProduct(dto);
                        stripePlanId = created.price.id;
                        this.logger.log(
                            `Created Stripe product for ${plan} (id=${stripePlanId})`,
                        );
                    }
                }

                await this.databaseService.repositories.subscriptionPlanModel.findOneAndUpdate(
                    { planName: plan },
                    {
                        planName: plan,
                        stripePlanId: shouldCreateInStripe
                            ? stripePlanId
                            : null,
                        unitAmount: dto.unitAmount,
                        interval: dto.interval,
                        features: features,
                    },
                    { upsert: true, new: true },
                );

                this.logger.log(`Upserted ${plan} with features into database`);
            } catch (error) {
                this.logger.error(
                    `Failed to seed ${plan}: ${error.message}`,
                    error.stack,
                );
                throw error;
            }
        }

        this.logger.log(
            'All subscription plans with features have been seeded',
        );
    }

    private checkFeatureUpdates(
        existing: any,
        newFeatures: Map<SubscriptionFeature, number | boolean>,
    ): boolean {
        if (!existing.features || existing.features.size !== newFeatures.size) {
            return true;
        }

        for (const [key, value] of newFeatures.entries()) {
            if (existing.features.get(key) !== value) {
                return true;
            }
        }

        return false;
    }
}
