import { Link } from 'react-router-dom';
import { EMPTY, edge, formatOdds, formatPercent0, formatSigned, implied, isPlayable } from './analysisMath';
import { fmt } from '../shared/format';

const FORM_CLASS = { V: 'is-win', O: 'is-draw', F: 'is-loss' };

function FormPills({ results }) {
  if (!results.length) return <span className="mq-muted mq-text-13">Ingen form</span>;
  return (
    <span className="aip-form-pills">
      {results.map((r, i) => <span key={i} className={`aip-form-pill ${FORM_CLASS[r]}`}>{r}</span>)}
    </span>
  );
}

/** "3V · 1O · 1F" seen from the home team. */
const h2hRecord = (h) => `${h.homeWins ?? 0}V · ${h.draws ?? 0}O · ${h.homeLosses ?? 0}F`;

/** "21/3 -25" (date of a past meeting). */
const meetingDate = (iso) => {
  const d = new Date(/[zZ]$/.test(iso) ? iso : `${iso}Z`);
  return `${d.getUTCDate()}/${d.getUTCMonth() + 1} -${String(d.getUTCFullYear()).slice(2)}`;
};

function HeadToHead({ h2h }) {
  if (h2h === undefined) return <p className="mq-muted mq-text-14 mq-m0">Hämtar inbördes möten…</p>;
  if (h2h === null) return <p className="mq-muted mq-text-14 mq-m0">Kunde inte hämta inbördes möten.</p>;
  if (!h2h.numberOfMatches) return <p className="mq-muted mq-text-14 mq-m0">Inga tidigare möten hittades.</p>;
  const n = h2h.numberOfMatches;
  return (
    <div className="aip-h2h">
      <div>
        <span className="mq-muted">Hemmalaget · {n} möten</span>
        <span className="mq-strong">{h2hRecord(h2h)}</span>
      </div>
      <div>
        <span className="mq-muted">Mål/match</span>
        <span className="mq-strong">{h2h.goalsPerMatch == null ? EMPTY : fmt(h2h.goalsPerMatch, 1)}</span>
      </div>
      {h2h.bttsCount != null && (
        <div><span className="mq-muted">Båda gjorde mål</span><span className="mq-strong">{h2h.bttsCount} av {n}</span></div>
      )}
      {h2h.over25Count != null && (
        <div><span className="mq-muted">Över 2,5 mål</span><span className="mq-strong">{h2h.over25Count} av {n}</span></div>
      )}
      {h2h.meetings?.length > 0 && (
        <ul className="aip-meetings" aria-label="Senaste mötena">
          {h2h.meetings.slice(0, 5).map((m) => (
            <li key={`${m.kickoffTime}-${m.homeTeam}`}>
              <span className="mq-muted">{meetingDate(m.kickoffTime)}</span>
              <span>{m.homeTeam} – {m.awayTeam}</span>
              <span className="mq-strong">{m.homeGoals}–{m.awayGoals}</span>
            </li>
          ))}
        </ul>
      )}
      <span className="mq-muted mq-text-12">
        {h2h.source === 'db' ? 'Från sparade resultat' : 'Från football-data (sammanfattning)'}
      </span>
    </div>
  );
}

/**
 * Analysis of the selected match: table form, head-to-head, the AI's reasoning and the markets with edge.
 * @param {{ match: import('../shared/matchData').WeekendMatch, h2h: object | null | undefined,
 *           pickedIndex?: number, onToggleMarket: (idx: number) => void }} props
 *        h2h: undefined = loading, null = failed
 */
export default function MatchAnalysis({ match, h2h, pickedIndex, onToggleMarket }) {
  return (
    <section aria-labelledby="analys" className="aip-col-analysis mq-panel">
      <div className="aip-analysis-head">
        <h2 id="analys" className="aip-analysis-title">{match.home} – {match.away}</h2>
        <span className="aip-analysis-meta">{match.league} · {match.kickoff}</span>
      </div>

      <div className="aip-info-grid">
        <div className="aip-info-card">
          <h3 className="aip-h3">Form · senaste 5</h3>
          <div className="mq-stack-8">
            <div className="mq-row-between mq-gap-8 aip-form-row"><span className="mq-text-14">{match.home}</span><FormPills results={match.homeForm} /></div>
            <div className="mq-row-between mq-gap-8 aip-form-row"><span className="mq-text-14">{match.away}</span><FormPills results={match.awayForm} /></div>
          </div>
        </div>
        <div className="aip-info-card">
          <h3 className="aip-h3">Skador &amp; avstängda</h3>
          {/* No injury source in the system yet */}
          <p className="mq-muted mq-text-14 mq-m0">
            Ingen skadedata i systemet ännu. AI-bedömningen nedan kan nämna skador den känner till.
          </p>
        </div>
        <div className="aip-info-card">
          <h3 className="aip-h3">Inbördes möten</h3>
          <HeadToHead h2h={h2h} />
        </div>
      </div>

      <div className="aip-ai-box">
        <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor"
             strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="aip-ai-icon">
          <path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.1 2.1M16.3 16.3l2.1 2.1M5.6 18.4l2.1-2.1M16.3 7.7l2.1-2.1" />
          <circle cx="12" cy="12" r="3" />
        </svg>
        <div className="mq-stack-4">
          <strong className="mq-text-14">AI-bedömning</strong>
          <p className="aip-ai-text">
            {match.ai || <>Ingen AI-analys för matchen ännu. Kör analysen under <Link to="/admin">Admin</Link>.</>}
          </p>
        </div>
      </div>

      <div className="aip-table-scroll">
        <table className="aip-table">
          <thead>
            <tr>
              <th scope="col">Marknad</th>
              <th scope="col">AI-val</th>
              <th scope="col" className="is-num">Odds</th>
              <th scope="col" className="is-num">Bolagets %</th>
              <th scope="col" className="is-num">AI %</th>
              <th scope="col" className="is-num">Edge</th>
              <th scope="col"><span className="mq-visually-hidden">Åtgärd</span></th>
            </tr>
          </thead>
          <tbody>
            {match.markets.map((k, idx) => {
              const playable = isPlayable(k);
              const e = playable ? edge(k.p, k.odds) : null;
              const on = pickedIndex === idx;
              return (
                <tr key={k.label}>
                  <td className="mq-muted">{k.label}</td>
                  <td className="mq-strong">{k.pick}</td>
                  <td className="is-num">{k.odds != null ? formatOdds(k.odds) : EMPTY}</td>
                  <td className="is-num mq-muted">{k.odds != null ? formatPercent0(implied(k.odds)) : EMPTY}</td>
                  <td className="is-num" title={k.source === 'form' ? 'Från lagens form i år, inte från AI:n' : undefined}>
                    {k.p != null ? formatPercent0(k.p) : EMPTY}{k.source === 'form' && <sup aria-hidden="true">*</sup>}
                  </td>
                  <td className="is-num">
                    {e == null
                      ? <span className="mq-muted">{EMPTY}</span>
                      : <span className={`aip-edge ${e > 0 ? 'is-positive' : 'is-negative'}`}>{formatSigned(e)}</span>}
                  </td>
                  <td className="is-num aip-td-action">
                    <button type="button" className={`aip-btn-market ${on ? 'is-on' : ''}`} aria-pressed={on}
                            disabled={!playable && !on}
                            title={playable ? undefined : 'Kräver både odds och AI-sannolikhet'}
                            onClick={() => onToggleMarket(idx)}>
                      {on ? 'I kupongen' : 'Lägg till'}
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <p className="mq-help">
        Edge = AI-sannolikhet × odds − 1. Positivt värde betyder att AI:n bedömer chansen som större än vad oddset
        betalar för. Odds är medianen bland spelbolagen. * Över/Under 2,5 bygger på hur stor andel av lagens matcher i
        år som gått över 2,5 mål, eftersom AI-analysen inte tippar antal mål.
      </p>
    </section>
  );
}
