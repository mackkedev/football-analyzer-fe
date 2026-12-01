import { describe, expect, it } from 'vitest';
import {
  bestEdge, couponPicks, isPlayable, couponStatus, couponSummary, edge, formatOdds, formatPercent0, formatPercent1,
  formatSigned, implied, toggleCoupon,
} from './analysisMath';
import { INITIAL_COUPON, MATCHES } from './analysisMath.fixtures';

describe('analysisMath', () => {
  it('implied probability and edge', () => {
    expect(implied(2)).toBe(0.5);
    expect(edge(0.68, 1.55)).toBeCloseTo(0.054, 10);
    expect(edge(0.27, 3.6)).toBeCloseTo(-0.028, 10);
  });

  it('best edge per match is the highest among its markets', () => {
    expect(formatSigned(bestEdge(MATCHES[0]))).toBe('+5,4 %');  // 1 (Arsenal)
    expect(formatSigned(bestEdge(MATCHES[3]))).toBe('+1,5 %');  // BTTS Ja
  });

  it('start coupon gives exactly the design values', () => {
    const s = couponSummary(couponPicks(MATCHES, INITIAL_COUPON), 4);
    expect(formatOdds(s.totalOdds)).toBe('4,35');
    expect(formatPercent1(s.prob)).toBe('26,5 %');
    expect(formatPercent1(s.breakEven)).toBe('23,0 %');
    expect(formatSigned(s.ev)).toBe('+15,4 %');
    expect(formatPercent1(s.stake)).toBe('1,2 %');
    expect(s.status).toEqual({ text: 'Value och nära målodds – kupongen är spelbar.', ok: true });
  });

  it('one pick per match: same market removes, another market replaces, null removes', () => {
    let c = toggleCoupon({}, 'f1', 0);
    expect(c).toEqual({ f1: 0 });
    c = toggleCoupon(c, 'f1', 2);
    expect(c).toEqual({ f1: 2 });
    expect(toggleCoupon(c, 'f1', 2)).toEqual({});
    expect(toggleCoupon({ f1: 0, f2: 1 }, 'f2', null)).toEqual({ f1: 0 });
  });

  it('status in the specified order', () => {
    expect(couponStatus(false, 1, 0, 4)).toEqual({ text: 'Ingen kupong ännu.', ok: false });
    expect(couponStatus(true, 4, -0.01, 4).ok).toBe(false);
    expect(couponStatus(true, 4, 0, 4).text).toBe('Negativt väntevärde – AI:n avråder från kupongen.');
    expect(couponStatus(true, 4.6, 0.1, 4).text).toBe('Value och nära målodds – kupongen är spelbar.');
    expect(couponStatus(true, 2, 0.1, 4).text)
      .toBe('Value, men under målodds. Lägg till ett spel med positiv edge – eller spela den som den är.');
    expect(couponStatus(true, 8, 0.1, 4).text).toBe('Value, men över målodds. Ta bort ett spel för att höja träffchansen.');
  });

  it('empty coupon and negative EV suggest no stake', () => {
    const empty = couponSummary([], 4);
    expect(empty.hasPicks).toBe(false);
    expect(empty.stake).toBe(0);
    const negative = couponSummary(couponPicks(MATCHES, { f2: 0 }), 4); // X at 3,60, edge −2,8 %
    expect(formatSigned(negative.ev)).toBe('−2,8 %');
    expect(negative.stake).toBe(0);
  });

  it('sv-SE formatting', () => {
    expect(formatOdds(1.7)).toBe('1,70');
    expect(formatPercent0(1 / 1.55)).toBe('65 %');
    expect(formatSigned(0)).toBe('+0,0 %');
  });

  it('markets without odds or AI % have no edge and never reach the coupon', () => {
    const match = { id: 'x', home: 'A', away: 'B', markets: [
      { label: '1X2', pick: '1', odds: null, p: 0.6 },
      { label: 'BTTS', pick: 'Ja', odds: 1.8, p: null },
      { label: 'Över/Under 2,5', pick: 'Över 2,5', odds: 2.0, p: 0.55 },
    ] };
    expect(isPlayable(match.markets[0])).toBe(false);
    expect(bestEdge(match)).toBeCloseTo(0.1, 10);
    expect(bestEdge({ markets: match.markets.slice(0, 2) })).toBeNull();
    expect(couponPicks([match], { x: 0 })).toEqual([]);
    expect(couponPicks([match], { x: 2 })).toHaveLength(1);
  });
});
