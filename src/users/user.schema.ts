import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';
import { UserType } from '../common/enums/userType.enum';
import { SignupType } from 'src/common/enums/signupType.enum';
import { OnboardingSteps } from 'src/common/enums/onboardingSteps.enum';

import { SubscriptionPlanDocument } from 'src/subscription/subscription.schema';

export type UserDocument = User & Document & { _id: Types.ObjectId };
export type UserSubscriptionDocument = Omit<
    UserSubscription,
    'subscriptionPlanId'
> & { subscriptionPlanId: SubscriptionPlanDocument };

export class UserSubscription {
    @Prop({ default: false })
    isSubscriptionActive: boolean;

    @Prop({ default: null, ref: 'SubscriptionPlan' })
    subscriptionPlanId: Types.ObjectId | null;

    @Prop({ default: false })
    cancellationRequested: boolean;

    @Prop({ default: null })
    subscriptionStartDate: Date | null;

    @Prop({ default: null })
    subscriptionEndDate: Date | null;

    @Prop({ default: 0 })
    totalBlogsCredits: number;

    @Prop({ default: 0 })
    blogCreditsUsed: number;

    @Prop({ default: 1 })
    blogPostCountPerWeek: number;
    @Prop({ default: false })
    hasUsedFreePlan: boolean;
}

const defaultSubscription = (): UserSubscription => ({
    isSubscriptionActive: false,
    subscriptionPlanId: null,
    cancellationRequested: false,
    subscriptionStartDate: null,
    subscriptionEndDate: null,
    totalBlogsCredits: 0,
    blogCreditsUsed: 0,
    blogPostCountPerWeek: 1,
    hasUsedFreePlan: false,
});

@Schema({ timestamps: true })
export class User {
    @Prop()
    firstName: string;

    @Prop()
    lastName: string;

    @Prop({ default: null })
    email: string;

    @Prop()
    authProvider: string;

    @Prop()
    socialId: string;

    @Prop({ default: false })
    isEmailVerified: boolean;

    @Prop({ default: false })
    isDelete: boolean;

    @Prop({ default: false })
    isBlocked: boolean;

    @Prop({ default: OnboardingSteps.BUSINESS_BASIC_DETAILS })
    onboardingStep: string;

    @Prop({ default: false })
    isOnboarded: boolean;

    @Prop({ default: null })
    businessId: Types.ObjectId;

    @Prop()
    profilePicUrl: string;

    @Prop({ default: 4 })
    titleGenerateCount: number;

    @Prop({ default: true })
    isAutoGenerateBlog: boolean;

    @Prop({ default: UserType.ADMIN, enum: UserType })
    userType: UserType;

    @Prop({ default: SignupType.EMAIL, enum: SignupType })
    signupType: SignupType;

    @Prop({ select: false })
    password: string;

    //STRIPE KEYS

    @Prop({ default: null, select: false })
    stripeCustomerId: string | null;

    @Prop({ default: null, select: false })
    stripeSubscriptionId: string | null;

    @Prop({ type: UserSubscription, default: defaultSubscription })
    subscription: UserSubscription;
}

export const UserSchema = SchemaFactory.createForClass(User);
UserSchema.index(
    { email: 1 },
    {
        unique: false,
        partialFilterExpression: { email: { $exists: true } },
    },
);
