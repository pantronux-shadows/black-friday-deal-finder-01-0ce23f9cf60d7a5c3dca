// compare.js — where two stores carry the same thing, and what the cut is
// worth when only one does.
//
// Two jobs, both about "is this actually cheaper":
//   1. a product two different stores both list, with the gap between them;
//   2. when no such pair exists, the deepest cuts against the anchor, so the
//      panel still tells a shopper where the real money is.
//
// Matching is deliberately strict: a wrong pairing would tell a shopper to
// compare two different things, which is worse than showing no comparison.

import { esc, usd } from './format.js';

// Words that carry no product identity, so they are dropped before matching.
const NOISE = new Set([
  'the', 'with', 'and', 'for', 'new', 'series', 'edition', 'model', 'inch',
  'smart', 'wifi', 'bluetooth', 'black', 'white', 'gen',
]);

function tokens(deal) {
  return deal.title
    .toLowerCase()
    .replace(/[^a-z0-9 ]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length > 1 && !NOISE.has(w));
}

// Jaccard over title words. Numbers are kept, because 50 and 55 are different
// televisions.
function similarity(a, b) {
  const A = new Set(tokens(a));
  const B = new Set(tokens(b));
  if (A.size === 0 || B.size === 0) return 0;
  let shared = 0;
  for (const w of A) if (B.has(w)) shared += 1;
  return shared / (A.size + B.size - shared);
}

function sameProduct(a, b) {
  if (a.brand !== b.brand) return false;
  if (a.cat !== b.cat) return false;
  return similarity(a, b) >= 0.6;
}

// Pairs of the same product at two different stores.
export function comparisons(deals) {
  const groups = [];
  const used = new Set();
  for (let i = 0; i < deals.length; i += 1) {
    if (used.has(deals[i].id)) continue;
    const group = [deals[i]];
    for (let j = i + 1; j < deals.length; j += 1) {
      if (used.has(deals[j].id)) continue;
      if (deals[j].store === deals[i].store) continue;
      if (sameProduct(deals[i], deals[j])) group.push(deals[j]);
    }
    if (group.length > 1 && new Set(group.map((d) => d.store)).size > 1) {
      group.forEach((d) => used.add(d.id));
      groups.push(group.sort((a, b) => a.sale - b.sale));
    }
  }
  return groups;
}

// The biggest falls against their own anchor: what a shopper should look at
// first when the board covers a single store.
function deepestCuts(deals, n) {
  return deals
    .map((d) => ({ d, off: d.was > d.sale ? 1 - d.sale / d.was : 0 }))
    .filter((x) => x.off > 0.0001)
    .sort((a, b) => b.off - a.off)
    .slice(0, n);
}

export function comparePanel(deals) {
  const groups = comparisons(deals);
  if (groups.length > 0) {
    const rows = groups
      .slice(0, 3)
      .map((group) => {
        const best = group[0];
        const other = group[1];
        const gap = other.sale - best.sale;
        return `<tr class="best">
        <td>${esc(best.title)}</td>
        <td class="num">${usd(best.sale)}</td>
        <td>${esc(best.store)}</td>
        <td class="num">${usd(other.sale)}</td>
        <td>${esc(other.store)}</td>
        <td class="num">${gap > 0.009 ? `saves ${usd(gap)}` : 'same price'}</td>
      </tr>`;
      })
      .join('');
    return `<aside class="compare" aria-label="The same product at two stores">
    <h2>One product, two stores</h2>
    <p>Where two retailers carry the same thing, here is the gap. A tie is a tie — neither store wins.</p>
    <table>
      <thead><tr><th>Product</th><th>Cheaper</th><th>At</th><th>Also</th><th>At</th><th>Gap</th></tr></thead>
      <tbody>${rows}</tbody>
    </table>
  </aside>`;
  }

  // One store: show the deepest falls against their own anchor instead, which
  // is the same question — is this really cheaper — asked of a single seller.
  const cuts = deepestCuts(deals, 4);
  if (cuts.length === 0) return '';
  const rows = cuts
    .map(({ d, off }) => `<tr class="best">
        <td>${esc(d.title)}</td>
        <td class="num">${usd(d.sale)}</td>
        <td class="num">${usd(d.was)}</td>
        <td class="num">${Math.round(off * 100)}%</td>
        <td>${esc(d.wasSrc === 'compare-at' ? 'store list' : 'maker list')}</td>
        <td class="num">${usd(d.was - d.sale)} off</td>
      </tr>`)
    .join('');
  return `<aside class="compare" aria-label="The deepest cuts against their own anchor">
    <h2>The four deepest cuts</h2>
    <p>Measured against the price each product normally sells at, and where that anchor came from.</p>
    <table>
      <thead><tr><th>Product</th><th>Now</th><th>Usual</th><th>Off</th><th>Anchor</th><th>Saved</th></tr></thead>
      <tbody>${rows}</tbody>
    </table>
  </aside>`;
}
