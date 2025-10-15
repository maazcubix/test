import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Types } from 'mongoose';
import { Document } from 'mongoose';
import { Business } from 'src/business/business.schema';

export type CategoryDocument = Category & Document;

@Schema({ timestamps: true })
export class Category {
    @Prop({ required: true })
    id: number; // WordPress category ID

    @Prop({ required: true, trim: true })
    name: string; // Category name

    @Prop({ trim: true, lowercase: true })
    slug: string; // URL-friendly slug

    @Prop({ default: '' })
    description: string; // Category description

    @Prop({
        type: Types.ObjectId,
        ref: Business.name,
        required: true,
        index: true,
    })
    businessId: Types.ObjectId;
}

export const CategorySchema = SchemaFactory.createForClass(Category);
