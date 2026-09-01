import { html } from '../../lib/html.mjs';
import { layout } from '../layout.mjs';

export function homePage(req) {
  const body = html`
  <section class="hero">
    <div class="hero__text">
      <p class="eyebrow">A shop for cats and everything they love</p>
      <h1>Find your <span class="accent">purring</span> friend</h1>
      <p class="lead">Kittens and grown-up cats from trusted catteries, plus food and treats delivered nationwide.</p>
      <div class="hero__cta">
        <a class="btn btn--primary" href="/cats">See the cats</a>
        <a class="btn btn--ghost" href="/food">Choose food</a>
      </div>
    </div>
  </section>`;

  return layout(req, { page: 'home', body });
}
