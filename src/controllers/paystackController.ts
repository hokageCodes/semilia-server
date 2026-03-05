import axios from 'axios';
import { Request, Response } from 'express';

// Initialize Paystack payment
export const initializePaystackPayment = async (req: Request, res: Response) => {
  try {
    const { email, amount, orderId } = req.body;
    if (!email || !amount || !orderId) {
      return res.status(400).json({ message: 'Missing required fields' });
    }
    // Convert amount to kobo (Paystack expects amount in kobo)
    const paystackAmount = amount * 100;
    const response = await axios.post(
      'https://api.paystack.co/transaction/initialize',
      {
        email,
        amount: paystackAmount,
        metadata: { orderId },
        callback_url: process.env.PAYMENT_SUCCESS_URL,
      },
      {
        headers: {
          Authorization: `Bearer ${process.env.PAYSTACK_SECRET_KEY}`,
          'Content-Type': 'application/json',
        },
      }
    );
    return res.status(200).json(response.data);
  } catch (error: any) {
    return res.status(500).json({ message: 'Error initializing payment', error: error?.response?.data || error.message });
  }
};
