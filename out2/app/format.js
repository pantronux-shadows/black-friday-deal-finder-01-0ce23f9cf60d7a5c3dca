// format.js — money, dates and escaping, in one place so every surface agrees.
//
// Prices are formatted with a real grouping formatter rather than string
// surgery, and dates are always rendered in UTC with the zone spelled out:
// a check time with no zone is not a check time.

const money0 = new Intl.NumberFormat('en-US', {
  style: 'currency', currency: 'USD', maximumFractionDigits: 0,
});
const money2 = new Intl.NumberFormat('en-US', {
  style: 'currency', currency: 'USD', minimumFractionDigits: 2, maximumFractionDigits: 2,
});

// Whole dollars stay whole ($149), anything with cents keeps them ($42.48).
export function usd(n) {
  return Number.isInteger(n) ? money0.format(n) : money2.format(n);
}

export function pct(n) {
  return `${n}%`;
}

const dayFmt = new Intl.DateTimeFormat('en-US', {
  month: 'short', day: 'numeric', timeZone: 'UTC',
});
const timeFmt = new Intl.DateTimeFormat('en-US', {
  hour: '2-digit', minute: '2-digit', hour12: false, timeZone: 'UTC',
});

export function stamp(iso) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return `${dayFmt.format(d)}, ${timeFmt.format(d)} UTC`;
}

export function clock(iso) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return `${timeFmt.format(d)} UTC`;
}

// Everything interpolated into an innerHTML string goes through here.
const ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
export function esc(value) {
  return String(value).replace(/[&<>"']/g, (c) => ESC[c]);
}

// A hostname is the honest short name for "where this link goes".
export function hostOf(url) {
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return '';
  }
}
