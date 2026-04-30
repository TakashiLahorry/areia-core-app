export const formatCurrencyMasked = (cents: number) =>
  `R$ ${(Math.max(0, cents) / 100).toLocaleString("pt-BR", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;

export const parseCurrencyMaskedToCents = (value: string) => {
  const digitsOnly = value.replace(/\D/g, "");
  return digitsOnly ? Number(digitsOnly) : 0;
};
