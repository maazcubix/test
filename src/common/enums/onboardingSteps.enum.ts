export enum OnboardingSteps {
    BUSINESS_BASIC_DETAILS = 'businessBasicDetails',
    BUSINESS_OFFERINGS = 'businessOfferings',
    BUSINESS_INTEGRATION = 'businessIntegration',
    BUSINESS_SCHEDULE = 'businessSchedule',
}

export const onboardingStepOrder = {
    [OnboardingSteps.BUSINESS_BASIC_DETAILS]: 1,
    [OnboardingSteps.BUSINESS_OFFERINGS]: 2,
    [OnboardingSteps.BUSINESS_INTEGRATION]: 3,
    [OnboardingSteps.BUSINESS_SCHEDULE]: 4,
};
