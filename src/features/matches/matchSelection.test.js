import { describe, expect, it } from 'vitest';
import {
  DEFAULT_FILTER, DEFAULT_SELECTION, MAX_MATCHES, dayOptions, filterFixtures, groupByLeague, isFullData,
  partialDataText, pickInteresting, toggleSelection,
} from './matchSelection';

const full = { form: true, odds: true, ai: true };
const m = (id, over = {}) => ({
  id, league: 'Premier League', date: '2026-11-21', home: `Home${id}`, away: `Away${id}`,
  data: full, signal: 'Neutral', ...over,
});

const FIXTURES = [
  m('1', { home: 'Arsenal FC', away: 'Brentford FC', signal: 'Intressant' }),
  m('5', { home: 'Chelsea FC', away: 'Burnley FC' }),
  m('2', { home: 'Aston Villa FC', away: 'Newcastle United FC', signal: 'Intressant' }),
  m('3', { home: 'Fulham FC', away: 'Everton FC', date: '2026-11-22', signal: 'Intressant' }),
  m('4', { home: 'Leeds United FC', away: 'Wolverhampton Wanderers FC', date: '2026-11-22' }),
  m('7', { league: 'Championship', home: 'Norwich City FC', away: 'Millwall FC', signal: 'Intressant' }),
  m('8', { league: 'Championship', home: 'Wrexham AFC', away: 'Hull City AFC', data: { ...full, odds: false }, signal: 'Okänd' }),
  m('10', { league: 'Bundesliga', home: '1. FC Union Berlin', away: '1. FSV Mainz 05', date: '2026-11-22', data: { ...full, ai: false }, signal: 'Intressant' }),
];
const ids = (list) => list.map((f) => f.id);
const filter = (over) => ({ ...DEFAULT_FILTER, ...over });

describe('matchSelection', () => {
  it('limit 10 and an empty start selection', () => {
    expect(MAX_MATCHES).toBe(10);
    expect(DEFAULT_SELECTION).toEqual([]);
  });

  it('full data needs form, odds and an AI analysis', () => {
    expect(isFullData(FIXTURES[0])).toBe(true);
    expect(isFullData(FIXTURES[6])).toBe(false);
    expect(isFullData(FIXTURES[7])).toBe(false);
  });

  it('"Välj alla intressanta" adds interesting matches with full data, in list order', () => {
    expect(pickInteresting(['1', '5'], FIXTURES)).toEqual(['1', '5', '2', '3', '7']); // not 10: no AI analysis
    expect(pickInteresting([], FIXTURES, 2)).toEqual(['1', '2']);
  });

  it('day, league, search and full data filter together', () => {
    expect(ids(filterFixtures(FIXTURES, filter({ league: 'Bundesliga', day: '2026-11-22' })))).toEqual(['10']);
    expect(ids(filterFixtures(FIXTURES, filter({ day: '2026-11-22' })))).toEqual(['3', '4', '10']);
    const fullOnly = ids(filterFixtures(FIXTURES, filter({ onlyFull: true })));
    expect(fullOnly).not.toContain('8');
    expect(fullOnly).not.toContain('10');
    expect(ids(filterFixtures(FIXTURES, filter({ query: 'wolv' })))).toEqual(['4']);
    expect(ids(filterFixtures(FIXTURES, filter({ query: '  ARSENAL ' })))).toEqual(['1']);
    expect(ids(filterFixtures(FIXTURES, filter({ query: 'wolv', day: '2026-11-21' })))).toEqual([]);
  });

  it('toggle removes, adds last, and does nothing at the limit', () => {
    expect(toggleSelection(['1', '2'], '1')).toEqual(['2']);
    expect(toggleSelection(['2'], '1')).toEqual(['2', '1']);
    const ten = Array.from({ length: 10 }, (_, i) => `x${i}`);
    expect(toggleSelection(ten, 'x10', MAX_MATCHES)).toBe(ten);
    expect(toggleSelection(ten, 'x3', MAX_MATCHES)).toHaveLength(9);
  });

  it('groups by league in the given order and drops empty leagues', () => {
    const groups = groupByLeague(FIXTURES, ['Premier League', 'Serie A', 'Championship', 'Bundesliga']);
    expect(groups.map((g) => g.league)).toEqual(['Premier League', 'Championship', 'Bundesliga']);
    expect(ids(groups[0].fixtures)).toEqual(['1', '5', '2', '3', '4']);
  });

  it('day chips come from the dates that have matches', () => {
    expect(dayOptions(FIXTURES)).toEqual([
      { id: 'helg', label: 'Hela helgen' },
      { id: '2026-11-21', label: 'Lördag 21/11' },
      { id: '2026-11-22', label: 'Söndag 22/11' },
    ]);
    expect(dayOptions([])).toEqual([{ id: 'helg', label: 'Hela helgen' }]);
  });

  it('partial-data warning text', () => {
    expect(partialDataText([FIXTURES[0]])).toBeNull();
    expect(partialDataText([FIXTURES[6]])).toBe('1 vald match saknar delar av datan. AI:n analyserar dem med lägre säkerhet.');
    expect(partialDataText([FIXTURES[6], FIXTURES[7]]))
      .toBe('2 valda matcher saknar delar av datan. AI:n analyserar dem med lägre säkerhet.');
  });
});
