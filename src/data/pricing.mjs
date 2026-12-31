export function calculateTotals(subtotal) {
  const shipping = subtotal === 0 || subtotal >= 5000 ? 0 : 599;
  const tax = Math.round(subtotal * 0.08);
  return { subtotal, shipping, tax, total: subtotal + shipping + tax };
}

export const money = cents => '$' + (cents / 100).toFixed(2);
