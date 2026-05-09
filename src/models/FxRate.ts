import mongoose, { Document, Schema } from 'mongoose';

export interface IFxRate extends Document {
  baseCurrency: 'NGN';
  rates: {
    USD: number;
    CAD: number;
    GBP: number;
  };
  updatedBy?: mongoose.Types.ObjectId;
  updatedAt?: Date;
}

const FxRateSchema: Schema = new Schema(
  {
    baseCurrency: {
      type: String,
      enum: ['NGN'],
      default: 'NGN',
      unique: true,
      required: true,
    },
    rates: {
      USD: { type: Number, required: true, min: 0.0001 },
      CAD: { type: Number, required: true, min: 0.0001 },
      GBP: { type: Number, required: true, min: 0.0001 },
    },
    updatedBy: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: false,
    },
  },
  { timestamps: true }
);

const FxRate = mongoose.model<IFxRate>('FxRate', FxRateSchema);

export default FxRate;
