import mongoose, { Document, Schema } from 'mongoose';

export interface ILogbookEntry extends Document {
    image: string;
    caption: string;
    order: number;
    isActive: boolean;
    createdAt?: Date;
    updatedAt?: Date;
}

const LogbookSchema: Schema<ILogbookEntry> = new Schema(
    {
        image: { type: String, required: true },
        caption: { type: String, required: true, trim: true },
        order: { type: Number, default: 0 },
        isActive: { type: Boolean, default: true },
    },
    { timestamps: true }
);

LogbookSchema.index({ order: 1 });

const Logbook = mongoose.model<ILogbookEntry>('Logbook', LogbookSchema);
export default Logbook;
