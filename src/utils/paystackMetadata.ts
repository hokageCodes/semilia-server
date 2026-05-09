/**
 * Paystack stores custom metadata on transactions; shape may be flat `orderId`
 * or under `custom_fields` depending on channel/API version.
 */
export function orderIdFromPaystackTx(tx: { metadata?: Record<string, unknown> } | null | undefined): string | undefined {
  if (!tx?.metadata) return undefined;
  const m = tx.metadata as Record<string, unknown> & {
    custom_fields?: { variable_name?: string; value?: string }[];
  };
  const raw = m.orderId ?? m.custom_fields?.find((f) => f.variable_name === 'orderId')?.value;
  if (raw == null || raw === '') return undefined;
  return String(raw);
}
