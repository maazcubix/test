import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types, Schema as MongooseSchema } from 'mongoose';
import { SubscriptionFeature } from 'src/stripe/utils/subscription-plans';

export type SubscriptionPlanDocument = SubscriptionPlan &
    Document & { _id: Types.ObjectId };

@Schema()
export class SubscriptionPlan {
    @Prop({
        type: String,
        unique: true,
        required: true,
        index: true,
    })
    planName: string;

    @Prop({
        type: String,
        unique: true,
        sparse: true,
        default: null,
        index: true,
        select: false,
    })
    stripePlanId: string | null;

    @Prop({ type: Number, required: true, min: 0 })
    unitAmount: number;

    @Prop({
        type: String,
        enum: ['day', 'week', 'month', 'year'],
        default: 'month',
        required: true,
    })
    interval: 'day' | 'week' | 'month' | 'year';

    @Prop({
        type: Map,
        of: MongooseSchema.Types.Mixed,
        required: true,
        default: () => new Map(),
    })
    features: Map<SubscriptionFeature, number | boolean>;
}

export const SubscriptionPlanSchema =
    SchemaFactory.createForClass(SubscriptionPlan);
