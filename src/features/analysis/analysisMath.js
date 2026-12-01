/**
 * Pure calculations and sv-SE formatting for the AI-analys page. No React, no I/O — unit tested.
 */

/** @typedef {import('../shared/matchData').WeekendMatch} Match */
/** @typedef {import('../shared/matchData').Market} Market */
/** Coupon: match id → index of the chosen market in that match. At most one pick per match. */
/** @typedef {Record<string, number>} Coupon */

export const DEFAULT_TARGET_ODDS = 4;
/** Within ±15 % of the target odds counts as "nära målodds". */
const TARGET_TOLERANCE = 0.15;

/** Bookmaker's implied probability: 1 / odds. */
export const implied = (odds) => 1 / odds;

/** Edge of a bet: AI probability × odds − 1. Positive = the AI sees more chance than the odds pay for. */
export const edge = (p, odds) => p * odds - 1;

/** A market can be played (and has an edge) only with both a bookmaker price and an AI probability. */
export const isPlayable = (market) => market != null && market.odds != null && market.p != null;

/** Highest edge among the match's playable markets, or null when none is playable. */
export function bestEdge(match) {
  const edges = match.markets.filter(isPlayable).map((m) => edge(m.p, m.odds));
  return edges.length ? Math.max(...edges) : null;
}

/**
 * Click on a market: picking the market that is already in the coupon removes it, another market of the same
 * match replaces it, and `index === null` removes the match. Returns a new coupon.
 * @param {Coupon} coupon
 * @param {string} matchId
 * @param {number | null} index
 * @returns {Coupon}
 */
export function toggleCoupon(coupon, matchId, index) {
  const next = { ...coupon };
  if (index === null || next[matchId] === index) delete next[matchId];
  else next[matchId] = index;
  return next;
}

/**
 * The coupon's playable picks in match order.
 * @param {Match[]} matches
 * @param {Coupon} coupon
 */
export function couponPicks(matches, coupon) {
  return matches
    .filter((m) => coupon[m.id] !== undefined && isPlayable(m.markets[coupon[m.id]]))
    .map((m) => ({ matchId: m.id, match: `${m.home} – ${m.away}`, market: m.markets[coupon[m.id]] }));
}

/**
 * Totals for the coupon, assuming independent bets.
 * @param {{ market: Market }[]} picks
 * @param {number} [targetOdds]
 */
export function couponSummary(picks, targetOdds = DEFAULT_TARGET_ODDS) {
  const hasPicks = picks.length > 0;
  const totalOdds = picks.reduce((a, { market }) => a * market.odds, 1);
  const prob = picks.reduce((a, { market }) => a * market.p, 1);
  const breakEven = 1 / totalOdds;
  const ev = prob * totalOdds - 1;
  // ¼-Kelly, as a share of the budget
  const stake = hasPicks && ev > 0 ? (ev / (totalOdds - 1)) / 4 : 0;
  return { hasPicks, totalOdds, prob, breakEven, ev, stake, status: couponStatus(hasPicks, totalOdds, ev, targetOdds) };
}

/**
 * Advice for the coupon. `ok` = green status, otherwise orange.
 * @returns {{ text: string, ok: boolean }}
 */
export function couponStatus(hasPicks, totalOdds, ev, targetOdds = DEFAULT_TARGET_ODDS) {
  if (!hasPicks) return { text: 'Ingen kupong ännu.', ok: false };
  if (ev <= 0) return { text: 'Negativt väntevärde – AI:n avråder från kupongen.', ok: false };
  if (Math.abs(totalOdds - targetOdds) / targetOdds <= TARGET_TOLERANCE) {
    return { text: 'Value och nära målodds – kupongen är spelbar.', ok: true };
  }
  if (totalOdds < targetOdds) {
    return { text: 'Value, men under målodds. Lägg till ett spel med positiv edge – eller spela den som den är.', ok: true };
  }
  return { text: 'Value, men över målodds. Ta bort ett spel för att höja träffchansen.', ok: true };
}

// ---------- Formatting (shared with the other MATCHIQ pages) ----------

export { EMPTY, fmt, formatOdds, formatPercent0, formatPercent1, formatSigned } from '../shared/format';
