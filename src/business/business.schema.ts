import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';
import { BusinessType } from 'src/common/enums/businessType.enum';
import {
    HasUniqueTimesPerDay,
    ScheduleDayArray,
    ScheduleTimeRegex,
} from './utils';
import { BlogPublishStatus } from 'src/common/enums/blogPublishedStatus.enum';
import { BlogTypes } from 'src/common/enums/blogTypes.enum';
import {
    BlogPublishingPreference,
    ImageThemeSelection,
    WordpressPostDefaultStatus,
} from 'src/common/enums/blogGeneralSetting.enum';
import { BlogProvider } from 'src/common/enums/BlogProvider.enum';

export type BusinessDocument = Business & Document;

@Schema({ _id: false }) // Subdocument schema
class WordpressConfig {


    @Prop({ required: true })
    wordpressUsername: string;

    @Prop({ required: true })
    wordpressAppPass: string;

    @Prop({ required: false })
    apiKey?: string;
}
export const WordpressConfigSchema =
    SchemaFactory.createForClass(WordpressConfig);

@Schema({ _id: false }) // Subdocument schema
class StrapiConfig {
    @Prop({ required: true })
    url: string;

    @Prop({ required: true })
    apiToken: string;
}
export const StrapiConfigSchema = SchemaFactory.createForClass(StrapiConfig);

@Schema({ _id: false })
class BlogIntegration {
    @Prop({ type: String, enum: Object.values(BlogProvider), required: true })
    provider: BlogProvider;

    @Prop({ type: WordpressConfig, default: null })
    wordpress?: WordpressConfig;

    @Prop({ type: StrapiConfig, default: null })
    strapi?: StrapiConfig;
}

export const BlogIntegrationSchema =
    SchemaFactory.createForClass(BlogIntegration);

@Schema({ timestamps: true })
export class Business {
    @Prop()
    brandName: string;

    @Prop()
    description: string;

    @Prop()
    businessEmail: string;

    @Prop()
    websiteUrl: string;

    @Prop()
    businessWebsiteUrl: string;

    @Prop()
    industry: string;

    @Prop({
        default: null,
        type: {
            name: { type: String },
            iso2: { type: String },
            flag: { type: String },
            _id: { type: Types.ObjectId },
        },
    })
    country: {
        name: string;
        iso2: string;
        flag: string;
        _id: Types.ObjectId;
    };

    @Prop({
        default: null,
        type: {
            name: { type: String },
            _id: { type: Types.ObjectId },
        },
    })
    city: {
        name: string;
        _id: Types.ObjectId;
    };
    @Prop({
        default: null,
        type: {
            name: { type: String },
            _id: { type: Types.ObjectId },
        },
    })
    state: {
        name: string;
        _id: Types.ObjectId;
    };

    @Prop()
    timeZone: string;

    @Prop()
    language: string;

    @Prop({ default: null })
    isOnline: boolean;

    @Prop({ enum: BusinessType })
    businessType: BusinessType;

    @Prop()
    address: string;

    @Prop()
    postalCode: string;

    @Prop()
    phoneNumber: string;

    @Prop({ type: Types.ObjectId, required: true, index: true })
    userId: Types.ObjectId;

    @Prop({
        default: [],
        type: [
            {
                name: { type: String, required: true },
                link: { type: String },
                description: { type: String },
                metaImage: { type: String },
            },
        ],
    })
    offerings?: {
        name: string;
        link?: string;
        metaImage?: string;
        description?: string;
    }[];

    // @Prop({
    //     default: [],
    //     type: [
    //         {
    //             name: { type: String, required: true },
    //             link: { type: String },
    //             description: { type: String },
    //         },
    //     ],
    // })
    // products?: {
    //     name: string;
    //     link?: string;
    //     description?: string;
    // }[];

    @Prop({
        _id: false,
        type: [
            {
                day: { type: String, enum: ScheduleDayArray },
                times: [{ type: String, match: ScheduleTimeRegex }],
            },
        ],
        validate: {
            validator: HasUniqueTimesPerDay,
            message: 'Duplicate days or duplicate times within a day',
        },
    })
    postingSchedule?: { day: string; times: string[] }[];

    @Prop({
        type: BlogIntegration,
        default: null,
        nullable: true,
    })
    blogIntegration: BlogIntegration | null;

    @Prop({
        type: Object,
        default: () => ({
            blogType: BlogTypes.Random,
            blogPublishingPreference: BlogPublishingPreference.AUTO,
            blogImagesTheme: ImageThemeSelection.UNSPLASH,
            blogPostDefaultStatus: WordpressPostDefaultStatus.DRAFT,
        }),
        required: true,
    })
    blogSettings: {
        blogType: BlogTypes;
        blogPublishingPreference: BlogPublishingPreference;
        blogImagesTheme: ImageThemeSelection;
        blogPostDefaultStatus: WordpressPostDefaultStatus;
    };
    @Prop({ default: null })
    nextTitleCreationDate: Date;
}

export const BusinessSchema = SchemaFactory.createForClass(Business);
