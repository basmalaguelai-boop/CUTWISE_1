// How urgent a stock line is. Kept in one place so the page, the cards and the
// warnings all agree on the same thresholds.

export const LOW_STOCK = 3;

export const levelOf = (quantity) => {
  const qty = Number(quantity || 0);
  if (qty <= 0) return "out";
  if (qty <= LOW_STOCK) return "low";
  return "ok";
};