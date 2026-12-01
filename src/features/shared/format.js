/** sv-SE number formatting shared by the MATCHIQ pages: decimal comma, real minus sign. */

export const EMPTY = '—';
const MINUS = '−';

/** Fixed decimals with a decimal comma: 4.3478 → "4,35". */
export const fmt = (x, decimals) => x.toFixed(decimals).replace('.', ',');

/** Odds with 2 decimals: 1.7 → "1,70". */
export const formatOdds = (odds) => fmt(odds, 2);

/** Probability (0–1) as whole percent: 0.645 → "65 %". */
export const formatPercent0 = (p) => `${fmt(p * 100, 0)} %`;

/** Probability (0–1) with 1 decimal: 0.2655 → "26,5 %". */
export const formatPercent1 = (p) => `${fmt(p * 100, 1)} %`;

/** Signed with 1 decimal: 0.054 → "+5,4 %", −0.028 → "−2,8 %". */
export const formatSigned = (x) => `${x >= 0 ? '+' : MINUS}${fmt(Math.abs(x) * 100, 1)} %`;

/** "1 match" / "3 matcher". */
export const matchCount = (n) => `${n} ${n === 1 ? 'match' : 'matcher'}`;
