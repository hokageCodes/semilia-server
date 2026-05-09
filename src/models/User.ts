import mongoose, { Document, Schema } from 'mongoose';
import { IAddress } from '../types';

interface IUser extends Document {
    name: string;
    email: string;
    password: string;
    role: string;
    addresses: IAddress[];
    emailVerified: boolean;
    emailVerificationCode?: string;
    emailVerificationExpiry?: Date;
}

const UserSchema: Schema = new Schema({
    name: {
        type: String,
        required: true,
    },
    email: {
        type: String,
        required: true,
        unique: true,
    },
    password: {
        type: String,
        required: true,
        select: false,
    },
    role: {
        type: String,
        enum: ['user', 'admin'],
        default: 'user',
    },
    addresses: {
        type: [
            {
                street: { type: String, required: true, trim: true },
                city: { type: String, required: true, trim: true },
                state: { type: String, required: true, trim: true },
                country: { type: String, required: true, trim: true },
                zipCode: { type: String, required: true, trim: true },
                type: { type: String, enum: ['shipping', 'billing'], default: 'shipping' },
            }
        ],
        default: [],
        validate: [(arr: any[]) => arr.length <= 5, 'Maximum 5 addresses allowed'],
    },
    emailVerified: { type: Boolean, default: false },
    emailVerificationCode: { type: String, select: false },
    emailVerificationExpiry: { type: Date, select: false },
}, { timestamps: true });

const User = mongoose.model<IUser>('User', UserSchema);

export default User;