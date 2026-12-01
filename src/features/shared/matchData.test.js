import { describe, expect, it } from 'vitest';
import {
  buildMarkets, dayLabel, formResults, kickoffLabel, orderLeagues, parseUtc, signalFor, stockholmDate, toWeekendMatch,
} from './matchData';

const matchDto = (over = {}) => ({
  id: 42,
  league: { id: 1, name: 'Premier League' },
  homeTeam: { id: 10, name: 'Arsenal FC' },
  awayTeam: { id: 11, name: 'Brentford FC' },
  kickoffTime: '2026-11-21T15:00:00', // UTC from the backend
  odds: { home: 1.55, draw: 4.4, away: 6.0, over25: 1.72, under25: 2.1, bttsYes: null, bttsNo: null },
  ...over,
});
const analysis = {
  match: { id: 42 }, resultPrediction: '1', resultConfidence: 0.68, bttsPrediction: false, bttsConfidence: 0.52,
  reasoning: 'Starkt hemmalag.',
};
const forms = new Map([
  [10, { team: { id: 10 }, last5Form: 'WWDWW', over25Pct: 70 }],
  [11, { team: { id: 11 }, last5Form: 'LWLDL', over25Pct: 50 }],
]);

describe('matchData', () => {
  it('backend times are UTC and shown in Swedish time', () => {
    const at = parseUtc('2026-11-21T15:00:00');
    expect(at.toISOString()).toBe('2026-11-21T15:00:00.000Z');
    expect(parseUtc('2026-11-21T15:00:00Z').getTime()).toBe(at.getTime());
    expect(kickoffLabel(at)).toBe('Lör 16:00'); // CET = UTC+1
    expect(stockholmDate(parseUtc('2026-11-21T23:30:00'))).toBe('2026-11-22'); // after midnight in Sweden
    expect(kickoffLabel(parseUtc('2026-06-20T18:00:00'))).toBe('Lör 20:00'); // CEST = UTC+2
    expect(dayLabel('2026-11-22')).toBe('Söndag 22/11');
  });

  it('form letters become V/O/F', () => {
    expect(formResults('WWDLW')).toEqual(['V', 'V', 'O', 'F', 'V']);
    expect(formResults(null)).toEqual([]);
  });

  it('markets: AI tip + confidence for 1X2 and BTTS, form share for Över/Under 2,5', () => {
    const [x12, btts, totals] = buildMarkets({
      analysis, oddsDto: matchDto().odds, homeTeamForm: forms.get(10), awayTeamForm: forms.get(11),
      home: 'Arsenal FC', away: 'Brentford FC',
    });
    expect(x12).toEqual({ label: '1X2', pick: '1 (Arsenal FC)', odds: 1.55, p: 0.68, source: 'ai' });
    expect(btts).toEqual({ label: 'BTTS', pick: 'Nej', odds: null, p: 0.52, source: 'ai' }); // no BTTS odds
    expect(totals.pick).toBe('Över 2,5');
    expect(totals.odds).toBe(1.72);
    expect(totals.p).toBeCloseTo(0.6, 10);
    expect(totals.source).toBe('form');
  });

  it('double chance tip uses the combined price', () => {
    const [x12] = buildMarkets({ analysis: { resultPrediction: '1,X', resultConfidence: 0.8 }, oddsDto: matchDto().odds, home: 'A', away: 'B' });
    expect(x12.pick).toBe('1X (dubbelchans)');
    expect(x12.odds).toBeCloseTo(1 / (1 / 1.55 + 1 / 4.4), 10);
  });

  it('without analysis, odds or form the markets are empty but present', () => {
    const markets = buildMarkets({ analysis: null, oddsDto: null, home: 'A', away: 'B' });
    expect(markets.map((k) => k.label)).toEqual(['1X2', 'BTTS', 'Över/Under 2,5']);
    expect(markets.every((k) => k.p == null && k.odds == null)).toBe(true);
    expect(signalFor(markets)).toBe('Okänd');
  });

  it('a whole match view model', () => {
    const w = toWeekendMatch(matchDto(), analysis, forms);
    expect(w).toMatchObject({
      id: '42', leagueId: 1, league: 'Premier League', date: '2026-11-21', kickoff: 'Lör 16:00',
      home: 'Arsenal FC', away: 'Brentford FC', odds: [1.55, 4.4, 6.0],
      homeForm: ['V', 'V', 'O', 'V', 'V'], ai: 'Starkt hemmalag.',
      data: { form: true, odds: true, ai: true },
    });
    // 1X2: 0.68 × 1.55 − 1 = +5,4 % → interesting
    expect(w.signal).toBe('Intressant');

    const bare = toWeekendMatch(matchDto({ odds: null }), null, new Map());
    expect(bare.data).toEqual({ form: false, odds: false, ai: false });
    expect(bare.signal).toBe('Okänd');
  });

  it('leagues follow the app order, unknown ones last', () => {
    expect(orderLeagues(['Bundesliga', 'Eredivisie', 'Premier League', 'Championship', 'Bundesliga']))
      .toEqual(['Premier League', 'Bundesliga', 'Championship', 'Eredivisie']);
  });
});
