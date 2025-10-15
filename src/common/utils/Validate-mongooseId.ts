import mongoose from 'mongoose';

export const ValidateObjectId = (id: string) =>
    mongoose.Types.ObjectId.isValid(id);
