const formatter = new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 });

export function formatPrice(amount) {
  return `${formatter.format(amount)} ₽`;
}
