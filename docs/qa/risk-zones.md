# Plosia risk zones

Where a bug costs the most, in descending order.

1. **Payment** (`checkout`, MurPay gateway) — lost money and orders. Any change means a full regression of checkout and payment.
2. **Amount calculation** (`cart`, promo codes, delivery) — wrong discount or total. Test money at boundary values.
3. **Authorization** (`auth`) — the user gets kicked out of their account or cannot sign in.
4. **Checkout** (`checkout`) — delivery methods, cities, pickup points.
5. **Catalog** (`catalog`) — the most visited section: any bug here is immediately visible to many people.
6. **Orders and receipts** (`orders`) — the receipt is a document for the customer and must always open.
7. **Emails** (`mail`) — unpleasant, but does not break the purchase.

Shared code (`src/lib/`) affects all modules: changes in it call for broad regression, even if the commit is called “refactoring”.

## What you can usually skip

- Commits that only touch documentation, the README or tool configs.
- Texts and styles, if the logic around them did not change: a visual check is enough.
