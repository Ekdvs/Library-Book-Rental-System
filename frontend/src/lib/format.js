export const money = (n) => `$${Number(n ?? 0).toFixed(2)}`;

export const fmtDate = (d) =>
  new Date(d).toLocaleDateString(undefined, { dateStyle: "medium" });