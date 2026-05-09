import { Request, Response } from 'express';
import { z } from 'zod';
import FxRate from '../models/FxRate';

const DEFAULT_RATES = {
  USD: 1360.05,
  CAD: 993.71,
  GBP: 1856.43,
};

const fxRateUpdateSchema = z.object({
  USD: z.number().positive(),
  CAD: z.number().positive(),
  GBP: z.number().positive(),
});

export const getFxRates = async (_req: Request, res: Response) => {
  try {
    const existing = await FxRate.findOne({ baseCurrency: 'NGN' }).lean();
    const rates = existing?.rates ?? DEFAULT_RATES;

    res.status(200).json({
      baseCurrency: 'NGN',
      rates,
      updatedAt: existing?.updatedAt ?? null,
    });
  } catch (_error) {
    res.status(500).json({ message: 'Error retrieving FX rates' });
  }
};

export const updateFxRates = async (req: Request, res: Response) => {
  try {
    const parsed = fxRateUpdateSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        message: 'Invalid FX rates payload',
        errors: parsed.error.flatten(),
      });
    }

    const userId = (req as any).user?._id;
    const doc = await FxRate.findOneAndUpdate(
      { baseCurrency: 'NGN' },
      {
        $set: {
          rates: parsed.data,
          updatedBy: userId,
        },
      },
      { new: true, upsert: true, setDefaultsOnInsert: true }
    ).lean();

    res.status(200).json({
      baseCurrency: doc.baseCurrency,
      rates: doc.rates,
      updatedAt: doc.updatedAt,
    });
  } catch (_error) {
    res.status(500).json({ message: 'Error updating FX rates' });
  }
};
