// filter.js — the query the board is showing, and the deals that survive it.
//
// One job: take the raw deal list plus a filter state and give back a sorted,
// filtered array. No DOM here, so the same logic can be reasoned about alone.

import { percentOff, valueScore } from './verdict.js';

export function emptyState() {
  return { q: '', store: '', cat: '', minOff: 0, sort: 'best', stamp: '' };
}

// Free text has to match somewhere a shopper would look: the product, the
// brand, the store, the category, or the note about the condition.
function matchesText(deal, needle) {
  if (!needle) return true;
  const hay = `${deal.title} ${deal.brand} ${deal.store} ${deal.cat} ${deal.note}`.toLowerCase();
  return needle
    .split(/\s+/)
    .filter(Boolean)
    .every((word) => hay.includes(word));
}

export function applyFilters(deals, state) {
  const needle = state.q.trim().toLowerCase();
  const out = deals.filter((deal) => {
    if (!matchesText(deal, needle)) return false;
    if (state.store && deal.store !== state.store) return false;
    if (state.cat && deal.cat !== state.cat) return false;
    if (state.stamp && deal.low !== state.stamp) return false;
    if (state.minOff > 0 && percentOff(deal) < state.minOff) return false;
    return true;
  });
  return sortDeals(out, state.sort);
}

const SORTERS = {
  best: (a, b) => valueScore(b) - valueScore(a) || a.title.localeCompare(b.title),
  cut: (a, b) => percentOff(b) - percentOff(a) || a.sale - b.sale,
  low: (a, b) => a.sale - b.sale || percentOff(b) - percentOff(a),
  recent: (a, b) => b.checked.localeCompare(a.checked),
  store: (a, b) => a.store.localeCompare(b.store) || valueScore(b) - valueScore(a),
};

export function sortDeals(deals, sort) {
  const fn = SORTERS[sort] ?? SORTERS.best;
  return [...deals].sort(fn);
}

// Counts for the category chips, computed against every filter except the
// category itself, so the numbers never contradict what a click would show.
export function categoryCounts(deals, state) {
  const base = applyFilters(deals, { ...state, cat: '' });
  const counts = new Map();
  for (const deal of base) counts.set(deal.cat, (counts.get(deal.cat) ?? 0) + 1);
  return counts;
}
