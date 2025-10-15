import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';
import { BlogTypes } from 'src/common/enums/blogTypes.enum';

class BlogDetails {
    @Prop({ required: true, trim: true })
    title: string;

    @Prop({ required: true, trim: true, default: BlogTypes.Standard })
    blogType: string;

    @Prop({ required: true, trim: true })
    content: string;

    @Prop({ default: 'draft' })
    status: string;

    @Prop({ default: () => new Date() })
    createdAt: Date;

    @Prop({ default: null })
    publishedAt: Date | null;
}

export type TitlesDocument = Titles & Document & { _id: Types.ObjectId };

@Schema({ timestamps: true })
export class Titles {
    @Prop({ type: Types.ObjectId, required: true, index: true })
    businessId: Types.ObjectId;

    // @Prop({
    //     type: Types.ObjectId,
    //     required: true,
    //     index: true,
    //     ref: 'keywords',
    // })
    // keywordId: Types.ObjectId;

    @Prop({ required: true, trim: true })
    title: string;

    @Prop({ required: true, trim: true, unique: true })
    slug: string;

    @Prop({ required: true, trim: true, unique: true })
    keyword: string;

    @Prop({
        type: BlogDetails,
        default: null,
        validate: {
            validator: blogDetailValidator,
            message: 'title, content are required in blog details',
        },
    })
    blogDetails: BlogDetails | null;
}

export const TitlesSchema = SchemaFactory.createForClass(Titles);

function blogDetailValidator(val: BlogDetails) {
    if (val === null) return true;
    return val.title.length > 0 && val.content.length > 0;
}
