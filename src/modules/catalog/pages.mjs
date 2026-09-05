import { html } from '../../lib/html.mjs';
import { formatPrice } from '../../lib/money.mjs';
import { layout } from '../../views/layout.mjs';
import { formatAge } from './dto.mjs';

const TITLES = {
  cats: { title: 'Cats', lead: 'Every cat is vaccinated, litter-trained and waiting for a family.' },
  food: { title: 'Food and treats', lead: 'Dry and wet food, plus treats for training or just because.' },
};

export function catalogPage(req, kind) {
  const { title, lead } = TITLES[kind];
  const body = html`
  <section class="catalog" data-kind="${kind}">
    <header class="catalog__head">
      <div>
        <h1>${title}</h1>
        <p class="lead">${lead}</p>
      </div>
      <label class="select">
        <span>Sort by</span>
        <select name="sort" data-sort>
          <option value="">Popular first</option>
          <option value="price_asc">Price: low to high</option>
          <option value="price_desc">Price: high to low</option>
        </select>
      </label>
    </header>
    <div class="catalog__body">
      <div class="grid" data-grid aria-live="polite"><p class="muted">Loading...</p></div>
    </div>
  </section>`;
  return layout(req, { title, page: 'catalog', body });
}

export function catPage(req, cat) {
  const body = html`
  <nav class="crumbs"><a href="/cats">Cats</a> / <span>${cat.title}</span></nav>
  <article class="pet">
    <div class="pet__photo"><img src="${cat.image}" alt="${cat.title}, ${cat.breed.title}"></div>
    <div class="pet__info">
      <p class="eyebrow">${cat.breed.title}</p>
      <h1>${cat.title}</h1>
      <ul class="facts">
        <li><b>Age</b><span>${formatAge(cat.ageMonths)}</span></li>
        <li><b>Sex</b><span>${cat.sex === 'f' ? 'Female' : 'Male'}</span></li>
        <li><b>Color</b><span>${cat.colorTitle}</span></li>
      </ul>
      <p>${cat.description}</p>
      <ul class="tags">${cat.traits.map((t) => html`<li>${t}</li>`)}</ul>
      <div class="pet__buy">
        <span class="price price--big">${formatPrice(cat.price)}</span>
        <button class="btn btn--primary" data-add-to-cart="${cat.id}">Take me home</button>
      </div>
    </div>
  </article>`;
  return layout(req, { title: cat.title, page: 'cat', body });
}
