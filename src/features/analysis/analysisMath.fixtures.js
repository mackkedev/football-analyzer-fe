/**
 * Test data only: the design's four example matches (Main.dc.html), used to check the coupon maths against the
 * design's numbers. The app itself reads real matches from the backend (see ../shared/weekendData.js).
 */

/** @type {import('../shared/matchData').WeekendMatch[]} (only the fields the coupon maths uses) */
export const MATCHES = [
  {
    id: 'f1', home: 'Arsenal', away: 'Brentford', league: 'Premier League', kickoff: 'Lör 16:00',
    homeForm: ['V', 'V', 'O', 'V', 'V'], awayForm: ['F', 'V', 'F', 'O', 'F'],
    injuries: [{ who: 'Brentford · startande mittback', status: 'Borta' }, { who: 'Arsenal · ytter (rotation)', status: 'Osäker' }],
    h2h: '3V · 1O · 1F', h2hGoals: '2,8', h2hBtts: '2 av 5',
    ai: 'Starkt hemmalag i form mot ett bortalag utan sin ordinarie mittback. Modellen ger hemmaseger högre chans än marknaden. BTTS är nära jämvikt, ingen tydlig fördel.',
    markets: [
      { label: '1X2', pick: '1 (Arsenal)', odds: 1.55, p: 0.68 },
      { label: 'BTTS', pick: 'Nej', odds: 1.95, p: 0.52 },
      { label: 'Över/Under 2,5', pick: 'Över 2,5', odds: 1.72, p: 0.60 },
    ],
  },
  {
    id: 'f2', home: 'Aston Villa', away: 'Newcastle', league: 'Premier League', kickoff: 'Lör 18:30',
    homeForm: ['V', 'O', 'V', 'F', 'V'], awayForm: ['V', 'V', 'O', 'F', 'V'],
    injuries: [{ who: 'Aston Villa · defensiv mittfältare', status: 'Avstängd' }, { who: 'Newcastle · reservmålvakt', status: 'Borta' }],
    h2h: '2V · 1O · 2F', h2hGoals: '3,2', h2hBtts: '4 av 5',
    ai: 'Två offensiva lag och svag defensiv struktur när Villas sexa saknas. Båda lagen gör mål är modellens tydligaste spel. Oavgjort ger inget övertag.',
    markets: [
      { label: '1X2', pick: 'X', odds: 3.60, p: 0.27 },
      { label: 'BTTS', pick: 'Ja', odds: 1.65, p: 0.64 },
      { label: 'Över/Under 2,5', pick: 'Över 2,5', odds: 1.80, p: 0.57 },
    ],
  },
  {
    id: 'f3', home: 'Fulham', away: 'Everton', league: 'Premier League', kickoff: 'Sön 15:00',
    homeForm: ['O', 'V', 'F', 'V', 'O'], awayForm: ['F', 'O', 'O', 'F', 'V'],
    injuries: [{ who: 'Everton · anfallare', status: 'Borta' }],
    h2h: '2V · 2O · 1F', h2hGoals: '2,0', h2hBtts: '2 av 5',
    ai: 'Bortalaget saknar sin främsta målskytt och har gjort få mål på bortaplan. Låg målförväntan. Under 2,5 och hemmaseger har värde.',
    markets: [
      { label: '1X2', pick: '1 (Fulham)', odds: 2.10, p: 0.50 },
      { label: 'BTTS', pick: 'Nej', odds: 2.00, p: 0.49 },
      { label: 'Över/Under 2,5', pick: 'Under 2,5', odds: 1.70, p: 0.61 },
    ],
  },
  {
    id: 'f4', home: 'Leeds', away: 'Wolves', league: 'Premier League', kickoff: 'Sön 17:30',
    homeForm: ['F', 'V', 'F', 'O', 'V'], awayForm: ['O', 'F', 'V', 'F', 'O'],
    injuries: [{ who: 'Leeds · högerback', status: 'Osäker' }, { who: 'Wolves · mittback', status: 'Osäker' }],
    h2h: '1V · 3O · 1F', h2hGoals: '2,4', h2hBtts: '3 av 5',
    ai: 'Jämn match där marknaden redan prissätter rätt. Inget spel har positivt väntevärde av betydelse. Modellen föreslår att hoppa över matchen.',
    markets: [
      { label: '1X2', pick: '1 (Leeds)', odds: 2.25, p: 0.42 },
      { label: 'BTTS', pick: 'Ja', odds: 1.75, p: 0.58 },
      { label: 'Över/Under 2,5', pick: 'Över 2,5', odds: 1.95, p: 0.50 },
    ],
  },
];

/** Start state from the design: match f1 selected, one pick in each of f1–f3. */
export const INITIAL_SELECTED = 'f1';
export const INITIAL_COUPON = { f1: 0, f2: 1, f3: 2 };

