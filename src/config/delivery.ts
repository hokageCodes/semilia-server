export const DELIVERY_OPTIONS = {
  test_delivery: {
    label: 'Test Delivery (₦5)',
    description: '[TEST ONLY] ₦5 flat fee for payment testing — remove before going live',
    fee: 5,
    international: false,
  },
  lagos_mainland: {
    label: 'Lagos Mainland',
    description: 'Delivery within Lagos Mainland',
    fee: 3500,
    international: false,
  },
  lagos_island: {
    label: 'Lagos Island',
    description: 'Delivery within Lagos Island',
    fee: 4500,
    international: false,
  },
  nationwide_pickup: {
    label: 'Nationwide Pickup',
    description: 'Pick up at a designated location near you',
    fee: 6500,
    international: false,
  },
  nationwide_home: {
    label: 'Nationwide Home Delivery',
    description: 'Delivered to your doorstep anywhere in Nigeria',
    fee: 8500,
    international: false,
  },
  international: {
    label: 'International',
    description: 'Custom fee based on item weight — we will contact you with a quote',
    fee: 0, // pending manual calculation by admin
    international: true,
  },
} as const;

export type DeliveryMode = keyof typeof DELIVERY_OPTIONS;

export function getDeliveryFee(mode: string): number {
  if (mode in DELIVERY_OPTIONS) {
    return DELIVERY_OPTIONS[mode as DeliveryMode].fee;
  }
  throw new Error(`Invalid delivery mode: ${mode}`);
}

export function isValidDeliveryMode(mode: string): mode is DeliveryMode {
  return mode in DELIVERY_OPTIONS;
}
