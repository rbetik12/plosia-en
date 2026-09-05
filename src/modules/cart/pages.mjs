import { html } from '../../lib/html.mjs';
import { layout } from '../../views/layout.mjs';

export function cartPage(req) {
  const body = html`
  <h1>Cart</h1>
  <div class="cart" data-cart>
    <div class="cart__items" data-items><p class="muted">Loading...</p></div>
    <aside class="summary" data-summary hidden>
      <h3>Your order</h3>
      <dl class="summary__rows">
        <div><dt>Items</dt><dd data-subtotal></dd></div>
        <div class="summary__total"><dt>Total</dt><dd data-total></dd></div>
      </dl>
      <a class="btn btn--primary btn--block" href="/checkout">Proceed to checkout</a>
    </aside>
  </div>`;
  return layout(req, { title: 'Cart', page: 'cart', body });
}
