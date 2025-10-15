import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';

export type KeywordDocument = Keyword & Document & { _id: Types.ObjectId };

@Schema({ timestamps: true })
export class Keyword {
    @Prop({ type: Types.ObjectId, required: true, index: true })
    businessId: Types.ObjectId;

    @Prop()
    keyword: string;

    @Prop()
    volume: string;

    @Prop({ default: 0 })
    score: number;

    @Prop({ default: 0 })
    KD: number;
}

export const KeywordSchema = SchemaFactory.createForClass(Keyword);
KeywordSchema.index({ businessId: 1, keyword: 'text' });