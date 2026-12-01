import { useEffect, useMemo, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { DEFAULT_TARGET_ODDS, couponPicks, couponSummary, toggleCoupon } from './analysisMath';
import { useSelection } from '../shared/SelectionContext';
import useWeekendMatches from '../shared/useWeekendMatches';
import { loadHeadToHead } from '../shared/weekendData';
import MatchList from './MatchList';
import MatchAnalysis from './MatchAnalysis';
import CouponPanel from './CouponPanel';
import '../shared/matchiq.css';
import './AnalysisPage.css';

const STEPS = ['Välj matcher', 'Form · odds · H2H', 'AI-sannolikhet vs odds', 'Kupong mot målodds'];
const TRACKER = ['Avgjorda kuponger', 'ROI', 'Träff vs AI-förväntat', 'Slår stängningsoddset (CLV)'];

/** Head-to-head per match id, loaded when a match is opened: undefined = loading, null = failed. */
function useHeadToHead(matchId) {
  const [byId, setById] = useState({});
  useEffect(() => {
    if (!matchId || matchId in byId) return;
    let active = true;
    loadHeadToHead(matchId)
      .then((h) => { if (active) setById((m) => ({ ...m, [matchId]: h })); })
      .catch(() => { if (active) setById((m) => ({ ...m, [matchId]: null })); });
    return () => { active = false; };
  }, [matchId, byId]);
  return matchId ? byId[matchId] : undefined;
}

/**
 * "AI-analys" (/analys): the matches selected on /matcher, in pick order, with form, head-to-head, the AI's
 * reasoning and edge per market, and a coupon against the target odds.
 */
export default function AnalysisPage({ targetOdds = DEFAULT_TARGET_ODDS }) {
  const { matches, error, reload } = useWeekendMatches();
  const { selected: selectedIds, coupon, setCoupon } = useSelection();
  const [activeId, setActiveId] = useState(null);
  const location = useLocation();

  const selectedMatches = useMemo(
    () => selectedIds.map((id) => (matches || []).find((m) => m.id === id)).filter(Boolean),
    [selectedIds, matches],
  );
  const active = selectedMatches.find((m) => m.id === activeId) || selectedMatches[0];
  const h2h = useHeadToHead(active?.id);
  const picks = useMemo(() => couponPicks(selectedMatches, coupon), [selectedMatches, coupon]);
  const summary = useMemo(() => couponSummary(picks, targetOdds), [picks, targetOdds]);

  // Linked to the results tracker: scroll there once the page is rendered
  useEffect(() => {
    if (location.hash !== '#tracker') return undefined;
    const t = setTimeout(() => document.getElementById('tracker')?.scrollIntoView(), 0);
    return () => clearTimeout(t);
  }, [location.hash]);

  return (
    <div className="mq-page aip">
      <div className="mq-main">
        <section className="mq-intro">
          <div className="mq-intro-text">
            <h1 className="mq-h1">Dagens AI-analys</h1>
            <p className="mq-lead">
              Du väljer matcherna. Analysen hämtar form, odds och inbördes möten, AI:n räknar egna sannolikheter och
              jämför med spelbolagens odds. Bara spel där AI:n ser ett övertag hör hemma i kupongen.
            </p>
          </div>
          <ol aria-label="Så fungerar analysen" className="aip-steps">
            {STEPS.map((s, i) => (
              <li key={s}><span className="aip-step-num" aria-hidden="true">{i + 1}</span>{s}</li>
            ))}
          </ol>
        </section>

        {error && (
          <p className="mq-empty" role="alert">
            Kunde inte hämta matcherna: {error}{' '}
            <button type="button" className="aip-link-btn" onClick={reload}>Försök igen</button>
          </p>
        )}
        {!error && matches === null && <p className="mq-empty">Hämtar helgens matcher…</p>}

        {matches && (
          <div className="mq-columns">
            <MatchList matches={selectedMatches} activeId={active?.id} coupon={coupon} onSelect={setActiveId} />
            {active ? (
              <MatchAnalysis
                match={active}
                h2h={h2h}
                pickedIndex={coupon[active.id]}
                onToggleMarket={(idx) => setCoupon((c) => toggleCoupon(c, active.id, idx))}
              />
            ) : (
              <section className="aip-col-analysis mq-panel" aria-label="Analys">
                <p className="mq-empty">
                  Välj helgens matcher först. <Link to="/matcher">Lägg till matcher</Link>
                </p>
              </section>
            )}
            <CouponPanel
              picks={picks}
              summary={summary}
              targetOdds={targetOdds}
              onRemove={(matchId) => setCoupon((c) => toggleCoupon(c, matchId, null))}
            />
          </div>
        )}

        <section id="tracker" aria-labelledby="resultat" className="aip-tracker">
          <h2 id="resultat" className="mq-h2">Håller modellen?</h2>
          <div className="aip-tracker-grid">
            {TRACKER.map((t) => (
              <div key={t} className="aip-tracker-card">
                <div className="mq-text-13 mq-muted">{t}</div>
                <div className="aip-tracker-value">—</div>
              </div>
            ))}
          </div>
          <p className="mq-help">
            Fylls på när sparade kuponger avgjorts. Efter ett par hundra spel visar CLV och ROI om AI:n faktiskt hittar
            value eller bara har tur. AI:ns träffsäkerhet per match finns redan under <Link to="/accuracy">Accuracy</Link>.
          </p>
        </section>
      </div>
    </div>
  );
}
