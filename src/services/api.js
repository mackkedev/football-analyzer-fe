import axios from 'axios';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL ? `${import.meta.env.VITE_API_URL}/api` : '/api',
  timeout: 30000,
});

// ============ Leagues ============
export const getLeagues = () => api.get('/leagues').then(r => r.data);
export const getLeague = (id) => api.get(`/leagues/${id}`).then(r => r.data);
export const getLeagueTable = (id) => api.get(`/leagues/${id}/table`).then(r => r.data);
export const getLeagueResults = (id, limit = 30) => api.get(`/leagues/${id}/results`, { params: { limit } }).then(r => r.data);

// ============ Teams ============
export const getTeamMatches = (id, limit = 5) => api.get(`/teams/${id}/matches`, { params: { limit } }).then(r => r.data);

// ============ Matches ============
export const getWeekendMatches = (leagueId) => {
  const params = leagueId ? { leagueId } : {};
  return api.get('/matches/weekend', { params }).then(r => r.data);
};
export const getMatch = (id) => api.get(`/matches/${id}`).then(r => r.data);
export const getMatchesByGameweek = (id) => api.get(`/matches/gameweek/${id}`).then(r => r.data);
// Past meetings of the match's teams, seen from the home team (football-data, cached by the backend)
export const getMatchHeadToHead = (id) => api.get(`/matches/${id}/h2h`).then(r => r.data);

// ============ Analysis ============
export const getWeekendAnalyses = (leagueId) => {
  const params = leagueId ? { leagueId } : {};
  return api.get('/analysis/weekend', { params }).then(r => r.data);
};
export const getMatchAnalysis = (matchId) => api.get(`/analysis/match/${matchId}`).then(r => r.data);
export const generateAnalysis = (matchId) => api.post(`/analysis/generate/${matchId}`).then(r => r.data);
export const generateWeekendAnalyses = () => api.post('/analysis/generate/weekend').then(r => r.data);

// ============ Accuracy ============
export const getAccuracyOverview = (leagueId) => {
  const params = leagueId ? { leagueId } : {};
  return api.get('/accuracy/overview', { params }).then(r => r.data);
};
export const getGameweekAccuracy = (id) => api.get(`/accuracy/gameweek/${id}`).then(r => r.data);

// ============ Stryktipset/Europatipset agent (MATCHIQ) ============
// product = 'stryktipset' | 'europatipset'; endpoints with a round id need none
export const getAgentLatestRound = (product = 'stryktipset') =>
  api.get('/stryktipset/rounds/latest', { params: { product } }).then(r => r.data);
export const getAgentRound = (id) => api.get(`/stryktipset/rounds/${id}`).then(r => r.data);
export const getAgentRounds = (product = 'stryktipset') => api.get('/stryktipset/rounds', { params: { product } }).then(r => r.data);
export const getAgentRun = (id) => api.get(`/stryktipset/agent-runs/${id}`).then(r => r.data);
// roundId 'current' = this week's round. kind: FULL | CHECK | SETTLE. Runs in the background; poll the round.
export const startAgentRun = (roundId = 'current', kind = 'FULL', product = 'stryktipset') =>
  api.post(`/stryktipset/rounds/${roundId}/run`, null, { params: { kind, product } }).then(r => r.data);
// CSV "nr;1;X;2" per line
export const importAgentStreck = (roundId, csv) =>
  api.post(`/stryktipset/rounds/${roundId}/streck`, csv, { headers: { 'Content-Type': 'text/csv' } }).then(r => r.data);
// The rows actually submitted to Svenska Spel (the same file, or "1X21…" per line)
export const uploadPlayedCoupon = (roundId, fileName, content) =>
  api.post(`/stryktipset/rounds/${roundId}/played`, content, {
    headers: { 'Content-Type': 'text/plain', 'X-File-Name': encodeURIComponent(fileName || 'kupong.txt') },
  }).then(r => r.data);
// The agent's coupon as the file Svenska Spel accepts (kind FULL = the analysis, CHECK = the check before spelstopp)
export const agentCouponFileUrl = (roundId, kind = 'FULL') =>
  `${api.defaults.baseURL}/stryktipset/rounds/${roundId}/coupon-file?kind=${kind}`;
// The agent's coupon for the current draw as inputs for "Kupong & rader" (404 = no coupon yet)
export const getAgentFrame = (product = 'stryktipset') => api.get('/stryktipset/agent-frame', { params: { product } }).then(r => r.data);
export const getAgentLessons = (product = 'stryktipset') => api.get('/stryktipset/lessons', { params: { product } }).then(r => r.data);
export const getPublicBias = (product = 'stryktipset') => api.get('/stryktipset/public-bias', { params: { product } }).then(r => r.data);

// ============ Svenska Spel pools (Stryktipset / Europatipset) ============
// product: 'stryktipset' | 'europatipset'
export const getStryktipsetCurrent = (product = 'stryktipset') => api.get('/stryktipset/current', { params: { product } }).then(r => r.data);
export const getStryktipsetDraw = (drawNumber, product = 'stryktipset') => api.get(`/stryktipset/draw/${drawNumber}`, { params: { product } }).then(r => r.data);
export const getStryktipsetHistory = (product = 'stryktipset') => api.get('/stryktipset/history', { params: { product } }).then(r => r.data);
export const getStryktipsetLearnings = (product = 'stryktipset', limit = 10) => api.get('/stryktipset/learnings', { params: { product, limit } }).then(r => r.data);
export const learnFromResults = (product = 'stryktipset') => api.post('/admin/sync/stryktipset/learn', null, { params: { product }, timeout: 300000 }).then(r => r.data);
// Rows paying at least minPayout on 13 rätt (estimated), most likely first
export const getRowSelection = (product, rows, minPayout, aiWeight, variation = 0, seed, spikes, customProbabilities, mode, minAloneChance, excluded) =>
  api.get('/stryktipset/rows', { params: { product, rows, minPayout, aiWeight, variation, seed, spikes, customProbabilities, mode, minAloneChance, excluded }, timeout: 60000 }).then(r => r.data);
// AI reviews the computed rows (same settings + seed as the shown result) and suggests changes — can take a minute
export const reviewRows = (product, rows, minPayout, aiWeight, variation = 0, seed, spikes, customProbabilities, mode, minAloneChance, excluded) =>
  api.post('/stryktipset/rows/review', null, {
    params: { product, rows, minPayout, aiWeight, variation, seed, spikes, customProbabilities, mode, minAloneChance, excluded }, timeout: 180000,
  }).then(r => r.data);
// AI (Gemini + Google Search) estimates 1/X/2 probabilities for the current draw — can take a minute
export const runAiProbabilities = (product) =>
  api.post('/admin/sync/stryktipset/ai-probabilities', null, { params: { product }, timeout: 300000 }).then(r => r.data);
// registerPlayed: also save the rows as the coupon you submitted (settled on Sunday next to the agent's coupon)
export const downloadRowFile = async (product, rows, minPayout, aiWeight, variation = 0, seed, spikes, customProbabilities, mode, minAloneChance, excluded, registerPlayed = false) => {
  const res = await api.get('/stryktipset/rows/export', {
    params: { product, rows, minPayout, aiWeight, variation, seed, spikes, customProbabilities, mode, minAloneChance, excluded, registerPlayed }, responseType: 'blob', timeout: 60000,
  });
  const match = /filename="([^"]+)"/.exec(res.headers['content-disposition'] || '');
  const url = URL.createObjectURL(res.data);
  const a = document.createElement('a');
  a.href = url;
  a.download = match ? match[1] : `${product}-rader.txt`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
};
export const syncStryktipset = (product = 'stryktipset') => api.post('/admin/sync/stryktipset', null, { params: { product } }).then(r => r.data);
export const syncStryktipsetPredictions = (product = 'stryktipset') => api.post('/admin/sync/stryktipset/predictions', null, { params: { product }, timeout: 120000 }).then(r => r.data);
export const syncStryktipsetCoupon = (product = 'stryktipset', spikes) => api.post('/admin/sync/stryktipset/coupon', null, { params: { product, spikes }, timeout: 120000 }).then(r => r.data);

// ============ Admin ============
// Bookmaker odds for upcoming league matches (The Odds API); 400 when ODDS_API_KEY is not set
// Earlier seasons' played matches (history for head-to-head); a minute or two with football-data's rate limit
export const importHistorySeasons = (seasons = 2) => api.post('/admin/sync/history-seasons', null, { params: { seasons }, timeout: 600000 }).then(r => r.data);
export const syncOdds = () => api.post('/admin/sync/odds', null, { timeout: 300000 }).then(r => r.data);
export const syncFixtures = () => api.post('/admin/sync/fixtures', null, { timeout: 120000 }).then(r => r.data);
export const syncForm = () => api.post('/admin/sync/form', null, { timeout: 120000 }).then(r => r.data);
export const syncResults = () => api.post('/admin/sync/results').then(r => r.data);
export const syncAnalysis = () => api.post('/admin/sync/analysis', null, { timeout: 600000 }).then(r => r.data);
export const syncAccuracy = () => api.post('/admin/sync/accuracy').then(r => r.data);
export const syncAll = () => api.post('/admin/sync/all').then(r => r.data);

export default api;
