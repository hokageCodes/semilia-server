import mongoose, { Document, Schema } from 'mongoose';

export interface ICollection extends Document {
  name: string;
  description?: string;
  bannerImage?: string;
  season?: string;
  createdAt?: Date;
  updatedAt?: Date;
}

const CollectionSchema: Schema<ICollection> = new Schema({
  name: { type: String, required: true, unique: true, trim: true },
  description: { type: String },
  bannerImage: { type: String },
  season: { type: String },
  createdBy: { type: Schema.Types.ObjectId, ref: 'User' },
  updatedBy: { type: Schema.Types.ObjectId, ref: 'User' },
}, { timestamps: true });

const Collection = mongoose.model<ICollection>('Collection', CollectionSchema);
export default Collection;
