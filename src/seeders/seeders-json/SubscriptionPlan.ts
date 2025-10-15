import { CreateProductDto } from 'src/stripe/dtos';
import {
    PlanFeaturesConfig,
    SubscriptionFeature,
    SubscriptionPlanEnum,
} from 'src/stripe/utils/subscription-plans';

interface SeedPlan {
    plan: SubscriptionPlanEnum;
    dto: CreateProductDto;
    shouldCreateInStripe: boolean;
    features: Map<SubscriptionFeature, number | boolean>;
}

export const plansToSeed: SeedPlan[] = [
    {
        plan: SubscriptionPlanEnum.FREE,
        dto: {
            name: SubscriptionPlanEnum.FREE,
            interval: 'month',
            unitAmount: 0,
        },
        shouldCreateInStripe: false,
        features: PlanFeaturesConfig[SubscriptionPlanEnum.FREE],
    },
    {
        plan: SubscriptionPlanEnum.BASIC,
        dto: {
            name: SubscriptionPlanEnum.BASIC,
            interval: 'month',
            unitAmount: 5,
        },
        shouldCreateInStripe: true,
        features: PlanFeaturesConfig[SubscriptionPlanEnum.BASIC],
    },
    {
        plan: SubscriptionPlanEnum.PREMIUM,
        dto: {
            name: SubscriptionPlanEnum.PREMIUM,
            interval: 'month',
            unitAmount: 10,
        },
        shouldCreateInStripe: true,
        features: PlanFeaturesConfig[SubscriptionPlanEnum.PREMIUM],
    },
];
