/**
 * Turns the backend's data (weekend matches, AI analyses, league tables with form, bookmaker odds) into one view
 * model per match, shared by "Lägg till matcher" and "AI-analys". Pure functions — unit tested.
 */
import { LEAGUE_META } from '../../services/constants';
import { bestEdge } from '../analysis/analysisMath';

/** @typedef {'V' | 'O' | 'F'} FormResult */
/**
 * @typedef {object} Market
 * @property {'1X2' | 'BTTS' | 'Över/Under 2,5'} label
 * @property {string} pick       the AI's choice, "—" when unknown
 * @property {number | null} odds  bookmaker price for the pick
 * @property {number | null} p     the AI's probability 0–1 for the pick
 * @property {'ai' | 'form' | null} source  where p comes from
 */
/** @typedef {'Intressant' | 'Neutral' | 'Okänd'} Signal */
/**
 * @typedef {object} WeekendMatch
 * @property {string} id            match id (as a string)
 * @property {number} leagueId
 * @property {string} league
 * @property {string} date          'YYYY-MM-DD' in Swedish time
 * @property {string} kickoff       'Lör 16:00' in Swedish time
 * @property {string} home
 * @property {string} away
 * @property {[number, number, number] | null} odds  1, X, 2
 * @property {FormResult[]} homeForm
 * @property {FormResult[]} awayForm
 * @property {string | null} ai     the AI's reasoning
 * @property {Market[]} markets     1X2, BTTS, Över/Under 2,5 — always in this order
 * @property {{ form: boolean, odds: boolean, ai: boolean }} data
 * @property {Signal} signal
 */

const TZ = 'Europe/Stockholm';

/** The backend sends UTC times without a zone ("2026-11-21T15:00:00"). */
export function parseUtc(value) {
  if (!value) return null;
  return new Date(/[zZ]|[+-]\d\d:?\d\d$/.test(value) ? value : `${value}Z`);
}

/** 'YYYY-MM-DD' of the date in Swedish time. */
export function stockholmDate(date) {
  return new Intl.DateTimeFormat('en-CA', { timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit' })
    .format(date);
}

const WEEKDAYS_SHORT = ['Sön', 'Mån', 'Tis', 'Ons', 'Tor', 'Fre', 'Lör'];
const WEEKDAYS_LONG = ['Söndag', 'Måndag', 'Tisdag', 'Onsdag', 'Torsdag', 'Fredag', 'Lördag'];

/** Weekday index (0 = Sunday) of a 'YYYY-MM-DD' calendar date. */
const weekday = (dateKey) => new Date(`${dateKey}T12:00:00Z`).getUTCDay();

/** 'Lör 16:00' in Swedish time. */
export function kickoffLabel(date) {
  const time = new Intl.DateTimeFormat('sv-SE', { timeZone: TZ, hour: '2-digit', minute: '2-digit' }).format(date);
  return `${WEEKDAYS_SHORT[weekday(stockholmDate(date))]} ${time}`;
}

/** '2026-11-21' → 'Lördag 21/11'. */
export function dayLabel(dateKey) {
  const [, m, d] = dateKey.split('-').map(Number);
  return `${WEEKDAYS_LONG[weekday(dateKey)]} ${d}/${m}`;
}

/** football-data form 'WWDLW' → ['V','V','O','F','V']. */
export function formResults(form) {
  return (form || '').toUpperCase().split('')
    .map((c) => ({ W: 'V', D: 'O', L: 'F' })[c])
    .filter(Boolean);
}

const num = (v) => (v == null || Number.isNaN(Number(v)) ? null : Number(v));

/** Price of a double chance from the two outcome prices: 1 / (1/a + 1/b). */
const doubleChance = (a, b) => (a && b ? 1 / (1 / a + 1 / b) : null);

/** 1X2 market from the AI's tip ("1", "X", "2" or a double chance like "1,X") and its confidence. */
function resultMarket(analysis, odds, home, away) {
  const [o1, oX, o2] = odds || [null, null, null];
  const price = { 1: o1, X: oX, 2: o2 };
  const name = { 1: `1 (${home})`, X: 'X', 2: `2 (${away})` };
  const tip = (analysis?.resultPrediction || '').replace(/\s/g, '').toUpperCase();
  const signs = tip.split(',').filter((s) => s in price);
  const p = num(analysis?.resultConfidence);
  if (signs.length === 1) {
    return { label: '1X2', pick: name[signs[0]], odds: price[signs[0]] ?? null, p, source: 'ai' };
  }
  if (signs.length === 2) {
    return {
      label: '1X2', pick: `${signs.join('')} (dubbelchans)`,
      odds: doubleChance(price[signs[0]], price[signs[1]]), p, source: 'ai',
    };
  }
  return { label: '1X2', pick: '—', odds: null, p: null, source: null };
}

/** BTTS from the AI's yes/no and its confidence. */
function bttsMarket(analysis, oddsDto) {
  if (analysis?.bttsPrediction == null) return { label: 'BTTS', pick: '—', odds: null, p: null, source: null };
  const yes = analysis.bttsPrediction === true;
  return {
    label: 'BTTS', pick: yes ? 'Ja' : 'Nej',
    odds: num(yes ? oddsDto?.bttsYes : oddsDto?.bttsNo),
    p: num(analysis.bttsConfidence), source: 'ai',
  };
}

/** Över/Under 2,5: the AI doesn't predict it, so p is the two teams' share of matches over 2,5 this season. */
function totalsMarket(homeTeamForm, awayTeamForm, oddsDto) {
  const shares = [homeTeamForm?.over25Pct, awayTeamForm?.over25Pct].map(num).filter((v) => v != null);
  if (shares.length === 0) return { label: 'Över/Under 2,5', pick: '—', odds: null, p: null, source: null };
  const pOver = shares.reduce((a, b) => a + b, 0) / shares.length / 100;
  const over = pOver >= 0.5;
  return {
    label: 'Över/Under 2,5', pick: over ? 'Över 2,5' : 'Under 2,5',
    odds: num(over ? oddsDto?.over25 : oddsDto?.under25),
    p: over ? pOver : 1 - pOver, source: 'form',
  };
}

/** The three markets of a match, always in the order 1X2, BTTS, Över/Under 2,5. */
export function buildMarkets({ analysis, oddsDto, homeTeamForm, awayTeamForm, home, away }) {
  const odds = oddsTriple(oddsDto);
  return [
    resultMarket(analysis, odds, home, away),
    bttsMarket(analysis, oddsDto),
    totalsMarket(homeTeamForm, awayTeamForm, oddsDto),
  ];
}

function oddsTriple(oddsDto) {
  const t = [num(oddsDto?.home), num(oddsDto?.draw), num(oddsDto?.away)];
  return t.every((v) => v != null) ? t : null;
}

/** "Intressant" when some market has an edge above 2 %, "Okänd" when no market has both odds and an AI %. */
export function signalFor(markets) {
  const best = bestEdge({ markets });
  if (best == null) return 'Okänd';
  return best > 0.02 ? 'Intressant' : 'Neutral';
}

/**
 * One view model per match.
 * @param {object} matchDto       from /matches/weekend
 * @param {object | null} analysis from /analysis/weekend (has the reasoning)
 * @param {Map<number, object>} formByTeamId  TeamFormDto per team id, from the league tables
 * @returns {WeekendMatch}
 */
export function toWeekendMatch(matchDto, analysis, formByTeamId) {
  const at = parseUtc(matchDto.kickoffTime);
  const homeTeamForm = formByTeamId.get(matchDto.homeTeam?.id) || null;
  const awayTeamForm = formByTeamId.get(matchDto.awayTeam?.id) || null;
  const home = matchDto.homeTeam?.name || '?';
  const away = matchDto.awayTeam?.name || '?';
  const ai = analysis || matchDto.analysis || null;
  const markets = buildMarkets({ analysis: ai, oddsDto: matchDto.odds, homeTeamForm, awayTeamForm, home, away });
  const homeForm = formResults(homeTeamForm?.last5Form);
  const awayForm = formResults(awayTeamForm?.last5Form);
  const odds = oddsTriple(matchDto.odds);
  return {
    id: String(matchDto.id),
    leagueId: matchDto.league?.id,
    league: matchDto.league?.name || 'Okänd liga',
    date: at ? stockholmDate(at) : '',
    kickoff: at ? kickoffLabel(at) : '',
    kickoffAt: at ? at.getTime() : 0,
    home,
    away,
    odds,
    homeForm,
    awayForm,
    ai: analysis?.reasoning || null,
    markets,
    data: { form: homeForm.length > 0 && awayForm.length > 0, odds: odds != null, ai: ai != null },
    signal: signalFor(markets),
  };
}

/** Leagues in the app's usual order (LEAGUE_META), unknown ones last alphabetically. */
export function orderLeagues(names) {
  const known = Object.keys(LEAGUE_META);
  return [...new Set(names)].sort((a, b) => {
    const ia = known.indexOf(a), ib = known.indexOf(b);
    if (ia !== -1 || ib !== -1) return (ia === -1 ? 99 : ia) - (ib === -1 ? 99 : ib);
    return a.localeCompare(b, 'sv');
  });
}
