/** Formatting and small calculations for the Stryktipset and Europatipset agent pages (sv-SE). */

import { fmt } from '../shared/format';

export const SIGNS = ['1', 'X', '2'];

const DAYS = ['Sön', 'Mån', 'Tis', 'Ons', 'Tor', 'Fre', 'Lör'];
const pad = (n) => String(n).padStart(2, '0');

/** "1 | 1X | 2 | …" for copying the system to Svenska Spel. */
export const systemLine = (signs) => (signs || []).join(' | ');

/** Spelstopp as "Lör 15.59". */
export function formatSpelstopp(iso) {
  if (!iso) return '—';
  const d = new Date(iso);
  return `${DAYS[d.getDay()]} ${pad(d.getHours())}.${pad(d.getMinutes())}`;
}

/** Date and time as "fre 27/11 21.00". */
export function formatDayTime(iso) {
  if (!iso) return '—';
  const d = new Date(iso);
  return `${DAYS[d.getDay()].toLowerCase()} ${d.getDate()}/${d.getMonth() + 1} ${pad(d.getHours())}.${pad(d.getMinutes())}`;
}

/** Whole kronor with thin spaces: 22510 → "22 510 kr". */
export function formatKr(n) {
  if (n == null) return '—';
  return `${Math.round(n).toLocaleString('sv-SE')} kr`;
}

/** Large amounts compact: 851991 → "852 000 kr", 7505811 → "7,5 Mkr". */
export function formatPayout(n) {
  if (n == null) return '—';
  if (n >= 1_000_000) return `${fmt(n / 1_000_000, n >= 100_000_000 ? 0 : 1)} Mkr`;
  if (n >= 10_000) return `${(Math.round(n / 1000) * 1000).toLocaleString('sv-SE')} kr`;
  return formatKr(n);
}

/** "0,85–7,5 Mkr" style range. */
export function payoutRange(min, max) {
  if (min == null || max == null) return '—';
  return `${formatPayout(min)} – ${formatPayout(max)}`;
}

export const STRATEGY = {
  VALUE: 'Värde (chans × utdelning)',
  SOLO: 'Ensam om 13',
};

/** "384 rader · 384 kr av 512". */
export function rowsLabel(rows, costSek, budgetSek) {
  return `${rows} ${rows === 1 ? 'rad' : 'rader'} · ${costSek} kr av ${budgetSek}`;
}

/** P(13 rätt) as "0,83 %" and "1 på 120". */
export function formatP13(p) {
  if (!p) return { percent: '—', odds: '' };
  const decimals = p >= 0.1 ? 1 : p >= 0.001 ? 2 : 4;
  return { percent: `${fmt(p * 100, decimals)} %`, odds: `1 på ${Math.round(1 / p).toLocaleString('sv-SE')}` };
}

/** Agent probability against Svenska Folket: understreckat (worth more than people think) or överstreckat. */
export const UNDER_RATIO = 1.15;
export const OVER_RATIO = 0.85;

export function valuation(probability, streck) {
  if (probability == null || streck == null || streck <= 0) return null;
  const ratio = probability / streck;
  if (ratio >= UNDER_RATIO) return 'under';
  if (ratio <= OVER_RATIO) return 'over';
  return null;
}

export const PICK_TYPE = { SPIK: 'Spik', HALV: 'Halv', HEL: 'Hel' };

/** Run status for the page: Klar / Kör / Fel. */
export function runStatus(status) {
  switch (status) {
    case 'RUNNING': return { label: 'Kör', tone: 'running' };
    case 'DONE': return { label: 'Klar', tone: 'done' };
    case 'ABORTED': return { label: 'Fel (avbruten)', tone: 'error' };
    case 'FAILED': return { label: 'Fel', tone: 'error' };
    default: return { label: '—', tone: 'none' };
  }
}

/**
 * What differs between the agents' pages. The days are fallbacks: the times shown come from the backend's
 * nextRuns (the configured cron).
 */
export const PRODUCT_TEXT = {
  stryktipset: {
    name: 'Stryktipset', base: '/stryktipset',
    full: 'Fredagsanalys', check: 'Lördagskontroll', checkShort: 'lördagskontrollen', fullShort: 'fredagsanalysen',
    since: 'fredag', checkCoupon: 'lördagens kupong', settleDay: 'söndagen',
  },
  europatipset: {
    name: 'Europatipset', base: '/europatipset',
    full: 'Lördagsanalys', check: 'Söndagskontroll', checkShort: 'söndagskontrollen', fullShort: 'lördagsanalysen',
    since: 'lördag', checkCoupon: 'söndagens kupong', settleDay: 'måndagen',
  },
};

export const productText = (product) => PRODUCT_TEXT[product] || PRODUCT_TEXT.stryktipset;

/** Run kind as shown, e.g. FULL → 'Fredagsanalys' (Stryktipset) or 'Lördagsanalys' (Europatipset). */
export function runKindLabel(kind, product) {
  if (kind === 'SETTLE') return 'Rättning';
  const t = productText(product);
  return kind === 'CHECK' ? t.check : kind === 'FULL' ? t.full : kind;
}

export const RUN_KIND = { FULL: 'Fredagsanalys', CHECK: 'Lördagskontroll', SETTLE: 'Rättning' };

/** Next scheduled run as 'lör 18.00' (day and time only; the week is implied). */
export function formatNextRun(iso) {
  if (!iso) return null;
  const d = new Date(iso);
  return `${DAYS[d.getDay()].toLowerCase()} ${pad(d.getHours())}.${pad(d.getMinutes())}`;
}

/** Summed cost, winnings and result over the rounds that have a system. */
export function historyTotals(rounds) {
  const withSystem = (rounds || []).filter((r) => r.costSek != null);
  const cost = withSystem.reduce((s, r) => s + r.costSek, 0);
  const settled = withSystem.filter((r) => r.correct != null);
  const winnings = settled.reduce((s, r) => s + (r.winningsSek || 0), 0);
  // Net only over settled rounds: an open round's stake isn't lost yet
  const settledCost = settled.reduce((s, r) => s + r.costSek, 0);
  return { rounds: withSystem.length, settled: settled.length, cost, winnings, net: winnings - settledCost };
}

/** The same totals for the rows the user actually played (1 kr per row). */
export function playedTotals(rounds) {
  const played = (rounds || []).filter((r) => r.playedRows != null);
  const cost = played.reduce((s, r) => s + r.playedRows, 0);
  const settled = played.filter((r) => r.playedCorrect != null);
  const winnings = settled.reduce((s, r) => s + (r.playedWinningsSek || 0), 0);
  const settledCost = settled.reduce((s, r) => s + r.playedRows, 0);
  return { rounds: played.length, settled: settled.length, cost, winnings, net: winnings - settledCost };
}

/** Duration between two ISO times as "1 min 05 s" / "12 s". */
export function formatDuration(fromIso, toIso) {
  if (!fromIso || !toIso) return '—';
  const s = Math.max(0, Math.round((new Date(toIso) - new Date(fromIso)) / 1000));
  return s >= 60 ? `${Math.floor(s / 60)} min ${pad(s % 60)} s` : `${s} s`;
}

/** USD cost with 3-4 decimals: 0.0123 → "0,012 $". */
export function formatUsd(x) {
  if (x == null) return '—';
  return `${fmt(x, x > 0 && x < 0.001 ? 4 : 3)} $`;
}
