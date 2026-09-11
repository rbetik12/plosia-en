import { formatPrice } from '../../lib/money.mjs';

export function orderConfirmation(order, user) {
  const lines = order.items.map((item) => `  • ${item.title} × ${item.qty} — ${formatPrice(item.price * item.qty)}`);
  return {
    to: order.contacts.email || user.email,
    subject: `Order ${order.id} is paid`,
    text: [
      `Hello, ${user.name}!`,
      '',
      `We have received payment for order ${order.id} in the amount of ${formatPrice(order.total)}.`,
      '',
      'Your order:',
      ...lines,
      '',
      'Thank you for choosing Plosia!',
      'The Plosia team',
    ].join('\n'),
  };
}
