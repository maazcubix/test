import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import mongoose, { Document, Types } from 'mongoose';

export type StateDocument = State & Document;

@Schema({ timestamps: true })
export class State {
    @Prop({ type: Number, required: false })
    id: number;
    @Prop({ type: String, required: true, index: true })
    name: string;

    @Prop({ type: String, required: false })
    country_code: string;

    @Prop({ type: String })
    country_id: string;

    @Prop({ type: String, default: null })
    latitude: string;

    @Prop({ type: String, default: null })
    longitude: string;

    @Prop({ type: Types.ObjectId, required: true, index: true })
    countryId: Types.ObjectId;
}

export const StateSchema = SchemaFactory.createForClass(State);
