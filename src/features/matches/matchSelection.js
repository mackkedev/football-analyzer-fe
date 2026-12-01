/**
 * Pure logic for "Lägg till matcher": filtering, grouping and the selection of matches. Unit tested.
 */
import { dayLabel } from '../shared/matchData';

/** @typedef {import('../shared/matchData').WeekendMatch} WeekendMatch */
/**
 * @typedef {object} FixtureFilter
 * @property {string} day        'helg' or a date 'YYYY-MM-DD'
 * @property {string} league     'Alla' or a league name
 * @property {string} query      team search, case-insensitive
 * @property {boolean} onlyFull
 */

/** Largest number of matches that can be selected for analysis. */
export const MAX_MATCHES = 10;

/** Selection when nothing is saved yet. */
export const DEFAULT_SELECTION = [];

export const ALL_LEAGUES = 'Alla';
export const WHOLE_WEEKEND = 'helg';

/** @type {FixtureFilter} */
export const DEFAULT_FILTER = { day: WHOLE_WEEKEND, league: ALL_LEAGUES, query: '', onlyFull: false };

/** Form, odds and an AI analysis are all available. */
export const isFullData = (f) => f.data.form && f.data.odds && f.data.ai;

/**
 * Matches fitting every part of the filter, in their original order.
 * @param {WeekendMatch[]} fixtures
 * @param {FixtureFilter} filter
 */
export function filterFixtures(fixtures, { day, league, query, onlyFull }) {
  const q = (query || '').trim().toLowerCase();
  return fixtures.filter((f) => {
    if (day !== WHOLE_WEEKEND && f.date !== day) return false;
    if (league !== ALL_LEAGUES && f.league !== league) return false;
    if (onlyFull && !isFullData(f)) return false;
    if (q && !f.home.toLowerCase().includes(q) && !f.away.toLowerCase().includes(q)) return false;
    return true;
  });
}

/**
 * One group per league in `leagueOrder`, leaving out leagues with no matches.
 * @param {WeekendMatch[]} fixtures
 * @param {string[]} leagueOrder
 */
export function groupByLeague(fixtures, leagueOrder) {
  return leagueOrder
    .map((league) => ({ league, fixtures: fixtures.filter((f) => f.league === league) }))
    .filter((g) => g.fixtures.length > 0);
}

/**
 * Removes `id` if selected, otherwise adds it last when there is room; at the limit nothing changes.
 * @param {string[]} selected
 * @param {string} id
 * @param {number} [max]
 */
export function toggleSelection(selected, id, max = MAX_MATCHES) {
  if (selected.includes(id)) return selected.filter((x) => x !== id);
  if (selected.length >= max) return selected;
  return [...selected, id];
}

/**
 * Adds every "Intressant" match with full data that isn't selected yet, in list order, up to `max`.
 * @param {string[]} selected
 * @param {WeekendMatch[]} fixtures
 * @param {number} [max]
 */
export function pickInteresting(selected, fixtures, max = MAX_MATCHES) {
  const next = [...selected];
  fixtures.forEach((f) => {
    if (f.signal === 'Intressant' && isFullData(f) && !next.includes(f.id) && next.length < max) next.push(f.id);
  });
  return next;
}

/** Day chips: "Hela helgen" plus one per date that has matches, e.g. "Lördag 21/11". */
export function dayOptions(fixtures) {
  const dates = [...new Set(fixtures.map((f) => f.date).filter(Boolean))].sort();
  return [{ id: WHOLE_WEEKEND, label: 'Hela helgen' }, ...dates.map((d) => ({ id: d, label: dayLabel(d) }))];
}

/** The warning for selected matches with incomplete data, or null when all have full data. */
export function partialDataText(selectedFixtures) {
  const n = selectedFixtures.filter((f) => !isFullData(f)).length;
  if (n === 0) return null;
  return `${n}${n === 1 ? ' vald match saknar' : ' valda matcher saknar'} delar av datan. AI:n analyserar dem med lägre säkerhet.`;
}
