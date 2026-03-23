import mongoose, { Document, Schema } from 'mongoose';

export interface INewsletter extends Document {
    email: string;
    status: 'active' | 'unsubscribed';
    source: string;
    subscribedAt: Date;
    createdAt: Date;
    updatedAt: Date;
}

const NewsletterSchema: Schema = new Schema(
    {
        email: {
            type: String,
            required: true,
            unique: true,
            lowercase: true,
            trim: true,
        },
        status: {
            type: String,
            enum: ['active', 'unsubscribed'],
            default: 'active',
        },
        source: {
            type: String,
            default: 'website',
        },
    },
    {
        timestamps: true, // adds createdAt (= subscribedAt) and updatedAt
    }
);

const Newsletter = mongoose.model<INewsletter>('Newsletter', NewsletterSchema);
export default Newsletter;
