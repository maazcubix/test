import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';

export type SessionDocument = Session & Document & { _id: Types.ObjectId };

@Schema({ timestamps: true })
export class Session {
    @Prop({ index: true })
    userId: Types.ObjectId;

    @Prop()
    hash: string;
}

export const SessionSchema = SchemaFactory.createForClass(Session);
