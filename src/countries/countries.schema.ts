import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import mongoose, { Document, Types, Schema as MongooseSchema } from 'mongoose';

export type CountriesDocument = Countries & Document;

@Schema({ timestamps: true })
export class Countries {
    @Prop({ type: String, required: true })
    id: string;
    @Prop({ type: String, index: true })
    name: string;

    @Prop({ type: String })
    iso3: string;

    @Prop({ type: String })
    iso2: string;

    @Prop({ type: String })
    phonecode: string;

    @Prop({ type: String })
    capital: string;

    @Prop({ type: String })
    currency: string;

    @Prop({ type: String })
    currency_symbol: string;

    @Prop({ type: String })
    tld: string;

    @Prop({ type: String, default: null })
    native: string;

    @Prop({ type: String })
    region: string;

    @Prop({ type: String })
    subregion: string;

    @Prop({ type: String })
    timezones: string;

    @Prop({ type: String })
    translations: string;

    @Prop({ type: String })
    latitude: string;

    @Prop({ type: String })
    longitude: string;

    @Prop({ type: String })
    emoji: string;

    @Prop({ type: String })
    emojiU: string;

    @Prop()
    flag: string;

    @Prop({ type: String })
    wikiDataId: string;
}

export const CountriesSchema = SchemaFactory.createForClass(Countries);
CountriesSchema.index({ createdAt: -1 });
