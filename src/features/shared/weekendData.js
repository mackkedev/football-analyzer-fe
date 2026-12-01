import { getLeagueTable, getMatchHeadToHead, getWeekendAnalyses, getWeekendMatches } from '../../services/api';
import { toWeekendMatch } from './matchData';

/**
 * The weekend's matches for "Lägg till matcher" and "AI-analys", combined from the backend:
 * /matches/weekend (fixtures + odds), /analysis/weekend (the AI's tips and reasoning) and the league tables (form).
 * Cached briefly so switching between the two pages doesn't refetch.
 */

const TTL_MS = 2 * 60 * 1000;
let cached = null; // { at: number, promise: Promise<WeekendMatch[]> }

async function fetchWeekend() {
  const overview = await getWeekendMatches();
  const matches = (overview?.leagueMatches || []).flatMap((lm) => lm.matches || []);

  // Analyses and tables are extras: without them the matches still show, with less data
  const [analyses, tables] = await Promise.all([
    getWeekendAnalyses().catch(() => []),
    Promise.all([...new Set(matches.map((m) => m.league?.id).filter(Boolean))]
      .map((id) => getLeagueTable(id).catch(() => []))),
  ]);

  const analysisByMatch = new Map((analyses || []).map((a) => [a.match?.id, a]));
  const formByTeamId = new Map(tables.flat().map((row) => [row.team?.id, row]));
  return matches
    .map((m) => toWeekendMatch(m, analysisByMatch.get(m.id) || null, formByTeamId))
    .sort((a, b) => a.kickoffAt - b.kickoffAt);
}

/** @returns {Promise<import('./matchData').WeekendMatch[]>} */
export function loadWeekendMatches({ force = false } = {}) {
  if (force || !cached || Date.now() - cached.at > TTL_MS) {
    const promise = fetchWeekend();
    cached = { at: Date.now(), promise };
    // A failed load must not stay cached
    promise.catch(() => { if (cached?.promise === promise) cached = null; });
  }
  return cached.promise;
}

/** Head-to-head of one match: { numberOfMatches, homeWins, draws, homeLosses, goalsPerMatch }. */
export const loadHeadToHead = (matchId) => getMatchHeadToHead(matchId);
