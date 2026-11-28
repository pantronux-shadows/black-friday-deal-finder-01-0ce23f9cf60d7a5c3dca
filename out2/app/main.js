// main.js — the board's wiring: read the hash, paint, respond to input.
//
// One job: hold the filter state, hand it to the pure modules, and put the
// result on screen. No data and no formatting rules live here.

import { CATEGORIES, DEALS, STORE_NAMES } from './data.js';
import { applyFilters, categoryCounts, emptyState } from './filter.js';
import { clock, esc } from './format.js';
import { board, resultLine } from './render.js';
import { comparePanel } from './compare.js';
import { percentOff, STAMP_ORDER, stampLabel, stampOf } from './verdict.js';

const $ = (id) => document.getElementById(id);

const els = {
  q: $('q'), store: $('store'), off: $('off'), sort: $('sort'),
  cats: $('cats'), count: $('count'), reset: $('reset'), key: $('key'),
  app: $('app'), tally: $('tally'), lastCheck: $('last-check'),
};

// The URL carries the filters, so a filtered board can be linked or reloaded.
// #/?q=oled&store=Best+Buy&off=30&sort=cut&cat=TV&stamp=newlow
function readHash() {
  const raw = location.hash.replace(/^#\/?/, '');
  const params = new URLSearchParams(raw);
  const state = emptyState();
  state.q = params.get('q') ?? '';
  state.store = params.get('store') ?? '';
  state.cat = params.get('cat') ?? '';
  state.stamp = params.get('stamp') ?? '';
  state.minOff = Number(params.get('off') ?? 0) || 0;
  state.sort = params.get('sort') ?? 'best';
  if (!STORE_NAMES.includes(state.store)) state.store = '';
  if (!CATEGORIES.includes(state.cat)) state.cat = '';
  if (!STAMP_ORDER.includes(state.stamp)) state.stamp = '';
  return state;
}

function writeHash(state) {
  const params = new URLSearchParams();
  if (state.q) params.set('q', state.q);
  if (state.store) params.set('store', state.store);
  if (state.cat) params.set('cat', state.cat);
  if (state.stamp) params.set('stamp', state.stamp);
  if (state.minOff > 0) params.set('off', String(state.minOff));
  if (state.sort !== 'best') params.set('sort', state.sort);
  const next = params.toString() ? `#/?${params}` : '#/';
  if (next !== location.hash) history.replaceState(null, '', next);
}

// The four numbers at the top. Kept to what the board can actually prove:
// how many lines, how many stores, the deepest real cut, and how many lines
// are at their floor.
function paintTally() {
  const deepest = DEALS.reduce((best, d) => Math.max(best, percentOff(d)), 0);
  const floors = DEALS.filter((d) => d.low === 'newlow').length;
  const stores = new Set(DEALS.map((d) => d.store)).size;
  const items = [
    ['Deals on the board', String(DEALS.length)],
    ['Stores checked', String(stores)],
    ['Deepest cut', `${deepest}<small>% off</small>`],
    ['At their floor', `${floors}<small> of ${DEALS.length}</small>`],
  ];
  els.tally.innerHTML = items
    .map(([term, value]) => `<div><dt>${esc(term)}</dt><dd>${value}</dd></div>`)
    .join('');
}

function paintStoreOptions(state) {
  // Every store stays in the list so the control never reshuffles under the
  // pointer. Each count is what choosing it would show: the deals that pass
  // every other filter, which is why a store can read 0.
  const base = applyFilters(DEALS, { ...state, store: '' });
  const counts = new Map();
  for (const deal of base) counts.set(deal.store, (counts.get(deal.store) ?? 0) + 1);
  const options = STORE_NAMES
    .map((name) => `<option value="${esc(name)}">${esc(name)} (${counts.get(name) ?? 0})</option>`)
    .join('');
  els.store.innerHTML = `<option value="">All stores (${base.length})</option>${options}`;
}

function paintChips(state) {
  const counts = categoryCounts(DEALS, state);
  const all = DEALS.length;
  const chips = [
    { cat: '', label: 'Everything', n: [...counts.values()].reduce((a, b) => a + b, 0) || all },
    ...CATEGORIES.map((cat) => ({ cat, label: cat, n: counts.get(cat) ?? 0 })),
  ];
  els.cats.innerHTML = chips
    .map(
      (c) => `<button class="chip" type="button" data-cat="${esc(c.cat)}"
        aria-pressed="${c.cat === state.cat ? 'true' : 'false'}">${esc(c.label)}
        <span class="n">${c.n}</span></button>`,
    )
    .join('');
}

// The stamp key. Each stamp shows its count and doubles as a filter, so the
// signal on the board is also the way to read only the deals that carry it.
function paintKey(state) {
  // The counts follow the other filters (not the stamp itself), so a stamp
  // reading 0 means that click would empty the board.
  const base = applyFilters(DEALS, { ...state, stamp: '' });
  const counts = new Map();
  for (const deal of base) counts.set(deal.low, (counts.get(deal.low) ?? 0) + 1);
  els.key.innerHTML = STAMP_ORDER.filter((s) => DEALS.some((d) => d.low === s))
    .map((s) => {
      const sample = DEALS.find((d) => d.low === s);
      return `<button class="stamp s-${s}" type="button" data-stamp="${s}"
        aria-pressed="${state.stamp === s ? 'true' : 'false'}"
        title="${esc(stampOf(sample).why)}"><span class="glyph" aria-hidden="true">${stampOf(sample).glyph}</span>${esc(stampLabel(sample))}<span class="n">${counts.get(s) ?? 0}</span></button>`;
    })
    .join('');
}

function paint() {
  const state = readHash();
  els.q.value = state.q;
  els.off.value = String(state.minOff);
  els.sort.value = state.sort;

  const shown = applyFilters(DEALS, state);
  paintChips(state);
  paintKey(state);
  paintStoreOptions(state);
  // the store list is rebuilt on every paint, so its value is restored after
  els.store.value = state.store;
  // The board comes first so a screenshot leads with deals; the comparison
  // panel follows it, where it answers "is this really cheaper" after the
  // shopper has seen the prices.
  els.app.innerHTML = board(shown) + comparePanel(shown);
  els.count.textContent = resultLine(
    shown.length,
    DEALS.length,
    new Set(shown.map((d) => d.store)).size,
  );

  const dirty =
    state.q || state.store || state.cat || state.stamp || state.minOff > 0 || state.sort !== 'best';
  els.reset.hidden = !dirty;

  document.title = state.cat || state.q || state.stamp
    ? `${shown.length} deals — Markdown`
    : 'Markdown — a checked ledger of Black Friday prices';

  window.__shotReady = true;
}

function update(patch) {
  window.__shotReady = false;
  const next = { ...readHash(), ...patch };
  writeHash(next);
  paint();
}

// ── events ────────────────────────────────────────────────────────────────

let searchTimer = 0;
els.q.addEventListener('input', () => {
  clearTimeout(searchTimer);
  const value = els.q.value;
  searchTimer = setTimeout(() => update({ q: value }), 120);
});
els.store.addEventListener('change', () => update({ store: els.store.value }));
els.off.addEventListener('change', () => update({ minOff: Number(els.off.value) || 0 }));
els.sort.addEventListener('change', () => update({ sort: els.sort.value }));

els.cats.addEventListener('click', (event) => {
  const chip = event.target.closest('.chip');
  if (!chip) return;
  const cat = chip.dataset.cat ?? '';
  update({ cat: cat === readHash().cat ? '' : cat });
});

els.key.addEventListener('click', (event) => {
  const stampBtn = event.target.closest('[data-stamp]');
  if (!stampBtn) return;
  const stamp = stampBtn.dataset.stamp;
  update({ stamp: stamp === readHash().stamp ? '' : stamp });
});

els.reset.addEventListener('click', () => {
  els.q.value = '';
  update(emptyState());
});

window.addEventListener('hashchange', paint);

// ── boot ──────────────────────────────────────────────────────────────────

paintTally();
els.lastCheck.textContent = clock(
  DEALS.map((d) => d.checked).sort().at(-1),
);
if (!location.hash) history.replaceState(null, '', '#/');
paint();
