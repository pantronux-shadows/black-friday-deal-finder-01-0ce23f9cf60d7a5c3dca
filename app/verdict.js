// verdict.js — turns a deal's price history into the stamp a shopper reads.
//
// One job: decide whether a sale price is genuinely good, and say what the
// evidence for that call is. The stamp is not a percentage; a 60% cut off a
// fattened anchor is worse than a 20% cut off a real one.

const STAMPS = {
  newlow: {
    label: 'Lowest seen',
    glyph: '▼',
    weight: 5,
    why: 'the lowest price seen for this product, so far as the sources checked show',
  },
  strong: {
    label: 'Strong',
    glyph: '◆',
    weight: 4,
    why: 'well under the usual price and above the floor seen for it',
  },
  typical: {
    label: 'Routine dip',
    glyph: '◇',
    weight: 2,
    why: 'has been this cheap before, so it will be again',
  },
  routine: {
    label: 'Always on',
    glyph: '≡',
    weight: 1,
    why: 'sits near this price most of the year',
  },
  inflated: {
    label: 'Thin anchor',
    glyph: '!',
    weight: 0,
    why: 'the usual price is inflated, so the percentage overstates the saving',
  },
};

export function percentOff(deal) {
  if (!deal.was || deal.was <= deal.sale) return 0;
  return Math.round((1 - deal.sale / deal.was) * 100);
}

export function stampOf(deal) {
  return STAMPS[deal.low] ?? STAMPS.typical;
}

export function stampClass(deal) {
  return `s-${deal.low in STAMPS ? deal.low : 'typical'}`;
}

export function stampLabel(deal) {
  return stampOf(deal).label;
}

// The one line printed under each price. It says what the stamp rests on, and
// it never claims more than the evidence: "lowest seen" is bounded by the
// history that was actually checked, which the check time beside it dates.
// Kept short on purpose: the verdict cell is one line on the board.
export function evidence(deal) {
  const pct = percentOff(deal);
  switch (deal.low) {
    case 'newlow':
      return `Lowest seen — ${pct}% under the usual price, nothing lower in the history checked.`;
    case 'strong':
      return `Down ${pct}%, above the floor seen for it: a real cut, not a record.`;
    case 'typical':
      return `Down ${pct}%, but it has been this cheap before: a normal dip.`;
    case 'routine':
      return `Down ${pct}% off an anchor it rarely charges; it sits here most weeks.`;
    case 'inflated':
      return `Down ${pct}% on paper only: the usual price is inflated, ignore the cut.`;
    default:
      return `Down ${pct}% against the usual price.`;
  }
}

// A single number for "best value first". It blends how much the stamp can be
// trusted with the size of the cut, and damps the percentage by price so a
// $70 jump on a small item cannot outrank a real record low on a big one.
export function valueScore(deal) {
  const pct = Math.min(percentOff(deal), 80);
  const trust = stampOf(deal).weight;
  return trust * 100 + pct * 2 - Math.log10(Math.max(deal.sale, 1)) * 4;
}

export const STAMP_ORDER = ['newlow', 'strong', 'typical', 'routine', 'inflated'];
