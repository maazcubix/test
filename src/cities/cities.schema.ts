import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';

export type CityDocument = City & Document;

@Schema({ timestamps: true })
export class City {
    @Prop({ type: Number, required: false })
    id: number;

    @Prop({ type: String, required: true, index: true })
    name: string;

    @Prop({ type: String, required: false })
    state_id: number;

    @Prop({ type: String, required: false })
    state_code: string;

    @Prop({ type: String, required: false })
    state_name: string;

    @Prop({ type: String, required: false })
    country_id: string;

    @Prop({ type: String, required: false })
    country_code: string;

    @Prop({ type: String, required: false })
    country_name: string;

    @Prop({ type: String, default: null })
    latitude?: string;

    @Prop({ type: String, default: null })
    longitude?: string;

    @Prop({ type: String, default: null })
    wikiDataId?: string;

    @Prop({ type: Types.ObjectId, required: true, index: true })
    stateId: Types.ObjectId;
}

export const CitySchema = SchemaFactory.createForClass(City);
