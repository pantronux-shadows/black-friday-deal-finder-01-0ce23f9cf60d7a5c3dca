// render.js — one ledger line per deal, and the empty state.
//
// One job: turn a deal object into the markup one line of the ledger uses.
// The same markup is a table-like row on a desktop and a stacked card on a
// phone; the switch is CSS, so there is one place that knows a deal's shape.
// Every interpolated value is escaped; the only raw HTML is this file's own.

import { esc, stamp as stampTime, usd } from './format.js';
import { evidence, percentOff, stampClass, stampLabel, stampOf } from './verdict.js';

// The column headings. Kept here beside the row builder so the two can never
// drift apart, and printed once by board().
const COLUMNS = ['Deal', 'Store', 'Price', 'Was', 'Off', 'Verdict', 'Checked', ''];

function row(deal) {
  const off = percentOff(deal);
  const s = stampOf(deal);
  return `
<article class="row ${stampClass(deal)}" data-id="${esc(deal.id)}">
  <div class="c-deal">
    <h3>${esc(deal.title)}</h3>
    <p class="sub">${esc(deal.brand)} · ${esc(deal.cat)}</p>
  </div>
  <div class="c-store">${esc(deal.store)}</div>
  <div class="c-price"><span class="sale">${usd(deal.sale)}</span></div>
  <div class="c-was"><span class="was">${usd(deal.was)}</span></div>
  <div class="c-off"><span class="off">${off}%</span></div>
  <div class="c-verdict">
    <span class="stamp" title="${esc(s.why)}"><span class="glyph" aria-hidden="true">${s.glyph}</span>${esc(stampLabel(deal))}</span>
    <span class="ev">${esc(evidence(deal))}</span>
    ${deal.note ? `<span class="note">${esc(deal.note)}</span>` : ''}
  </div>
  <div class="c-check">
    <span class="checked">${esc(stampTime(deal.checked))}</span>
    <span class="src">${esc(deal.src)}</span>
  </div>
  <div class="c-link">
    <a class="card-link" href="${esc(deal.url)}" rel="noopener nofollow" target="_blank"
       aria-label="Open ${esc(deal.title)} at ${esc(deal.store)}">${esc(deal.store)}&nbsp;↗</a>
  </div>
</article>`;
}

export function board(deals) {
  if (deals.length === 0) return empty();
  const head = COLUMNS.map((label, i) =>
    `<span class="h h${i}">${esc(label)}</span>`).join('');
  return `<div class="ledger">
    <div class="head" aria-hidden="true">${head}</div>
    ${deals.map(row).join('')}
  </div>`;
}

export function empty() {
  return `<div class="empty">
    <strong>Nothing on the board matches that.</strong>
    Try a shorter search, or clear the category and discount filters — the board holds
    every deal that was checked, so a narrow filter can empty it.
  </div>`;
}

// The line under the filters: how many of the total are showing, and the range
// of stores in view. Reads as a sentence, not a debug readout.
export function resultLine(shown, total, stores) {
  if (shown === total) return `${total} deals on the board, all of them shown`;
  const where = stores === 1 ? '1 store' : `${stores} stores`;
  return `${shown} of ${total} deals shown, across ${where}`;
}
