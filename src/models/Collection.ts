import mongoose, { Document, Schema } from 'mongoose';

export interface ICollection extends Document {
  name: string;
  description?: string;
  bannerImage?: string;
  season?: string;
  createdBy?: mongoose.Types.ObjectId;
  updatedBy?: mongoose.Types.ObjectId;
  createdAt?: Date;
  updatedAt?: Date;
}

const CollectionSchema = new Schema<ICollection>({
  name: { type: String, required: true, unique: true, trim: true },
  description: { type: String },
  bannerImage: { type: String },
  season: { type: String },
  createdBy: { type: Schema.Types.ObjectId, ref: 'User' } as any,
  updatedBy: { type: Schema.Types.ObjectId, ref: 'User' } as any,
}, { timestamps: true });

const Collection = mongoose.model<ICollection>('Collection', CollectionSchema);
export default Collection;
