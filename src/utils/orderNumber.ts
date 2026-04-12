// Secure, unique order number generator for Semilia
// Format: SEM-YYYYMMDD-XXXXXX (random uppercase alphanumeric)

function randomString(length = 6) {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // No O/0/I/1 for clarity
  let result = '';
  for (let i = 0; i < length; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return result;
}

export async function generateOrderNumber(OrderModel: any) {
  const date = new Date();
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  let orderNumber;
  let exists = true;
  // Ensure uniqueness
  do {
    orderNumber = `SEM-${y}${m}${d}-${randomString(6)}`;
    exists = await OrderModel.exists({ orderNumber });
  } while (exists);
  return orderNumber;
}
