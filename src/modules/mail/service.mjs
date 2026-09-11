// Sending emails. In the demo environment emails are not sent out:
// they go to a test mailbox, which you can see on the /mail page.
import crypto from 'node:crypto';
import { orderConfirmation } from './templates.mjs';

const OUTBOX_LIMIT = 50;
const outbox = [];

export async function sendOrderConfirmation(order, user) {
  await deliver(orderConfirmation(order, user));
}

export function listOutbox() {
  return outbox;
}

async function deliver(message) {
  outbox.unshift({ id: crypto.randomUUID(), sentAt: new Date().toISOString(), ...message });
  outbox.length = Math.min(outbox.length, OUTBOX_LIMIT);
  console.log(`[mail] → ${message.to}: ${message.subject}`);
}
