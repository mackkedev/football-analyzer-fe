import { describe, expect, it } from 'vitest';
import {
  formatKr, formatP13, formatPayout, formatSpelstopp, historyTotals, payoutRange, playedTotals, rowsLabel, runStatus,
  systemLine, valuation, productText, runKindLabel, formatNextRun,
} from './agentFormat';

describe('agentFormat', () => {
  it('formats the system line for copying', () => {
    expect(systemLine(['1', '1X', '2', '1X2'])).toBe('1 | 1X | 2 | 1X2');
    expect(systemLine(null)).toBe('');
  });

  it('formats spelstopp as weekday and time', () => {
    expect(formatSpelstopp('2026-11-28T15:59:00')).toBe('Lör 15.59');
    expect(formatSpelstopp(null)).toBe('—');
  });

  it('formats rows, cost and budget', () => {
    expect(rowsLabel(384, 384, 512)).toBe('384 rader · 384 kr av 512');
    expect(rowsLabel(1, 1, 512)).toBe('1 rad · 1 kr av 512');
  });

  it('formats kronor and P(13)', () => {
    expect(formatKr(22510).replace(/\s/g, ' ')).toBe('22 510 kr');
    expect(formatP13(0.0083)).toEqual({ percent: '0,83 %', odds: '1 på 120' });
    expect(formatP13(0).percent).toBe('—');
  });

  it('marks understreckade and överstreckade signs', () => {
    expect(valuation(0.22, 0.14)).toBe('under');
    expect(valuation(0.5, 0.72)).toBe('over');
    expect(valuation(0.5, 0.5)).toBeNull();
    expect(valuation(null, 0.5)).toBeNull();
  });

  it('maps run status to Klar / Kör / Fel', () => {
    expect(runStatus('DONE').label).toBe('Klar');
    expect(runStatus('RUNNING').label).toBe('Kör');
    expect(runStatus('FAILED').label).toBe('Fel');
    expect(runStatus('ABORTED').tone).toBe('error');
  });

  it('formats payouts compactly', () => {
    expect(formatPayout(7505811)).toBe('7,5 Mkr');
    expect(formatPayout(12_400_000)).toBe('12,4 Mkr');
    expect(formatPayout(851991).replace(/\s/g, ' ')).toBe('852 000 kr');
    expect(payoutRange(851991, 7505811).replace(/\s/g, ' ')).toBe('852 000 kr – 7,5 Mkr');
  });

  it('sums the rows the user played separately', () => {
    const t = playedTotals([
      { playedRows: 101, playedCorrect: 13, playedWinningsSek: 1284560 },
      { playedRows: 64, playedCorrect: null },
      { playedRows: null },
    ]);
    expect(t).toEqual({ rounds: 2, settled: 1, cost: 165, winnings: 1284560, net: 1284459 });
  });

  it('sums cost and winnings over settled rounds', () => {
    const t = historyTotals([
      { costSek: 486, correct: 12, winningsSek: 22510 },
      { costSek: 384, correct: 9, winningsSek: 0 },
      { costSek: 512, correct: null, winningsSek: null },
      { costSek: null },
    ]);
    expect(t).toEqual({ rounds: 3, settled: 2, cost: 1382, winnings: 22510, net: 21640 });
  });

  it('names runs and texts per product', () => {
    expect(runKindLabel('FULL', 'stryktipset')).toBe('Fredagsanalys');
    expect(runKindLabel('CHECK', 'stryktipset')).toBe('Lördagskontroll');
    expect(runKindLabel('FULL', 'europatipset')).toBe('Lördagsanalys');
    expect(runKindLabel('CHECK', 'europatipset')).toBe('Söndagskontroll');
    expect(runKindLabel('SETTLE', 'europatipset')).toBe('Rättning');
    expect(productText('europatipset').base).toBe('/europatipset');
    expect(productText('europatipset').settleDay).toBe('måndagen');
    expect(productText(undefined).name).toBe('Stryktipset');
  });

  it('formats the next scheduled run', () => {
    expect(formatNextRun('2026-11-28T18:00:00')).toBe('lör 18.00');
    expect(formatNextRun('2026-11-30T10:00:00')).toBe('mån 10.00');
    expect(formatNextRun(null)).toBeNull();
  });
});
