export enum SubscriptionPlanEnum {
    FREE = 'FREE TIER',
    BASIC = 'BASIC TIER',
    PREMIUM = 'PREMIUM TIER',
}

export const SubscriptionPlans: ReadonlyArray<SubscriptionPlanEnum> =
    Object.freeze([
        SubscriptionPlanEnum.FREE,
        SubscriptionPlanEnum.BASIC,
        SubscriptionPlanEnum.PREMIUM,
    ]);

export const WebhookEvents = {
    SUBSCRIPTION_CREATED: 'customer.subscription.created',
    SUBSCRIPTION_UPDATED: 'customer.subscription.updated',
    SUBSCRIPTION_DELETED: 'customer.subscription.deleted',
};

export enum SubscriptionFeature {
    BLOG_POST_COUNT = 'BLOG_POST_COUNT',
    ANALYTICS_ACCESS = 'ANALYTICS_ACCESS',
    BLOG_CREDITS_PER_MONTH = 'BLOG_CREDITS_PER_MONTH',
}

type FeatureMap = Map<SubscriptionFeature, number | boolean>;

const createFeatureMap = (
    entries: [SubscriptionFeature, number | boolean][],
): FeatureMap => new Map(entries);

export const PlanFeaturesConfig: Record<SubscriptionPlanEnum, FeatureMap> = {
    [SubscriptionPlanEnum.FREE]: createFeatureMap([
        [SubscriptionFeature.BLOG_POST_COUNT, 1],
        [SubscriptionFeature.BLOG_CREDITS_PER_MONTH, 4],
    ]),
    [SubscriptionPlanEnum.BASIC]: createFeatureMap([
        [SubscriptionFeature.BLOG_POST_COUNT, 2],
        [SubscriptionFeature.ANALYTICS_ACCESS, true],
        [SubscriptionFeature.BLOG_CREDITS_PER_MONTH, 8],
    ]),
    [SubscriptionPlanEnum.PREMIUM]: createFeatureMap([
        [SubscriptionFeature.BLOG_POST_COUNT, 2],
        [SubscriptionFeature.ANALYTICS_ACCESS, true],
        [SubscriptionFeature.BLOG_CREDITS_PER_MONTH, 30],
    ]),
};
