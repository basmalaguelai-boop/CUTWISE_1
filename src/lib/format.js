export const mm = (value) => Number(value || 0).toLocaleString("en-US");

export const money = (value) =>
  Number(value || 0).toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

export const pct = (value) => Number(value || 0).toFixed(1);

export const signed = (value, digits = 0) => {
  const n = Number(value || 0);
  if (Math.abs(n) < 0.0001) return digits ? (0).toFixed(digits) : "0";
  const text = Math.abs(n).toLocaleString("en-US", {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  });
  return n > 0 ? `+${text}` : `−${text}`;
};

export const dateTime = (iso) => {
  if (!iso) return "—";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleString("en-GB", {
    timeZone: "Asia/Dubai",
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
};