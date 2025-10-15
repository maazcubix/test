import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';

export type AuthorsDocument = Author & Document & { _id: Types.ObjectId };

@Schema({ timestamps: true })
export class Author {
    @Prop({ type: String, required: true })
    wordpressId: String;

    @Prop({ type: Types.ObjectId, required: true, index: true })
    businessId: Types.ObjectId;

    @Prop({ default: 'conversational' })
    style: string;

    @Prop({ default: false })
    isDefault: boolean;

    @Prop()
    slug: string;

    @Prop()
    authorName: string;

    @Prop()
    email: string;

    @Prop()
    password: string;
}

export const AuthorsSchema = SchemaFactory.createForClass(Author);
