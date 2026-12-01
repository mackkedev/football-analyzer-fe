import { Fragment, useState } from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';
import { formatOdds, formatPercent0 } from '../shared/format';
import { PICK_TYPE, SIGNS, valuation } from './agentFormat';

/** Streck (Svenska Folket) and the agent's probability side by side for one sign. */
function SignBars({ sign, streck, agent }) {
  const tone = valuation(agent, streck);
  const width = (x) => `${Math.round(Math.min(1, x || 0) * 100)}%`;
  const label = tone === 'under' ? 'understreckat' : tone === 'over' ? 'överstreckat' : null;
  return (
    <div className={`ag-sign ${tone ? `is-${tone}` : ''}`} title={label ? `${sign}: ${label}` : undefined}>
      <span className="ag-sign-label">{sign}</span>
      <div className="ag-bars">
        <div className="ag-bar-row">
          <span className="ag-bar"><span className="ag-bar-fill is-streck" style={{ width: width(streck) }} /></span>
          <span className="ag-bar-num">{streck != null ? formatPercent0(streck) : '—'}</span>
        </div>
        <div className="ag-bar-row">
          <span className="ag-bar"><span className="ag-bar-fill is-agent" style={{ width: width(agent) }} /></span>
          <span className="ag-bar-num">{agent != null ? formatPercent0(agent) : '—'}</span>
        </div>
      </div>
      {label && <span className="mq-visually-hidden">{label}</span>}
    </div>
  );
}

function TeamNews({ side }) {
  if (!side) return null;
  const news = side.news;
  const form = side.form;
  return (
    <div className="ag-news-team">
      <div className="mq-strong">{side.team}</div>
      {!news && <p className="mq-help">Inga nyheter från nyhetskällan. Det agenten hittade på webben står i motiveringen.</p>}
      {news && !news.known && <p className="mq-help is-warning">Uppgifter saknas: {news.notes?.join(' ')}</p>}
      {news?.known && (
        <>
          {news.absences?.length > 0
            ? <ul className="ag-list">{news.absences.map((a) => <li key={a}>{a}</li>)}</ul>
            : <p className="mq-help">Inga kända skador eller avstängningar.</p>}
          {news.notes?.map((n) => <p key={n} className="mq-help">{n}</p>)}
        </>
      )}
      {form?.known && (
        <p className="mq-help">
          Form: <span className="ag-form">{form.last5}</span>
          {form.leaguePosition ? ` · plats ${form.leaguePosition}` : ''}
        </p>
      )}
      {form?.recentMatches?.length > 0 && (
        <ul className="ag-list mq-text-12">{form.recentMatches.map((m) => <li key={m}>{m}</li>)}</ul>
      )}
      {form?.note && <p className="mq-text-12 mq-muted">{form.note}</p>}
      {(news?.source || form?.source) && (
        <p className="mq-text-12 mq-muted">Källa: {[news?.source, form?.source].filter(Boolean).join(', ')}</p>
      )}
    </div>
  );
}

function Details({ match }) {
  return (
    <div className="ag-details">
      <div className="ag-details-text">
        {match.summary
          ? <p className="mq-m0">{match.summary}</p>
          : <p className="mq-help">Ingen motivering än – agenten har inte bedömt matchen.</p>}
        {match.adjustmentReason && (
          <p className="mq-text-14 mq-m0"><span className="mq-muted">Justering: </span>{match.adjustmentReason}</p>
        )}
        {match.uncertain && <p className="mq-text-14 mq-m0 is-warning">Osäkra uppgifter – marknadens sannolikhet används.</p>}
        <dl className="ag-facts">
          {match.odds && (<><dt>Odds</dt><dd>{match.odds.map(formatOdds).join(' · ')}</dd></>)}
          {match.market && (<><dt>Marknaden</dt><dd>{match.market.map(formatPercent0).join(' · ')}</dd></>)}
          {match.agent && (<><dt>Agenten</dt><dd>{match.agent.map(formatPercent0).join(' · ')}</dd></>)}
          {match.fridayStreck && (<><dt>Streck vid analysen</dt><dd>{match.fridayStreck.map(formatPercent0).join(' · ')}</dd></>)}
        </dl>
      </div>
      <div className="ag-news">
        <TeamNews side={match.news?.home} />
        <TeamNews side={match.news?.away} />
      </div>
    </div>
  );
}

/** The 13 matches: streck vs the agent's probability, chosen signs, and the reasoning on click. */
export default function AgentMatchTable({ matches }) {
  const [open, setOpen] = useState(null);
  return (
    <div className="ag-table-wrap mq-panel">
      <table className="ag-table">
        <thead>
          <tr>
            <th scope="col">Nr</th>
            <th scope="col">Match</th>
            <th scope="col">
              <span className="ag-legend"><span className="ag-dot is-streck" /> Streck <span className="ag-dot is-agent" /> Agenten</span>
            </th>
            <th scope="col" title="Antal rader i kupongen med varje tecken">Kupong (rader)</th>
            <th scope="col">Resultat</th>
            <th scope="col"><span className="mq-visually-hidden">Visa motivering</span></th>
          </tr>
        </thead>
        <tbody>
          {matches.map((m) => {
            const isOpen = open === m.matchNo;
            const toggle = () => setOpen(isOpen ? null : m.matchNo);
            const hit = m.outcome && m.signs ? m.signs.includes(m.outcome) : null;
            return (
              <Fragment key={m.matchNo}>
                <tr className={`ag-row ${isOpen ? 'is-open' : ''}`} onClick={toggle}>
                  <td className="ag-num">{m.matchNo}</td>
                  <td>
                    <div className="mq-strong">{m.home} – {m.away}</div>
                    <div className="mq-text-12 mq-muted">{m.league}{m.uncertain ? ' · osäker' : ''}</div>
                  </td>
                  <td>
                    <div className="ag-signs">
                      {SIGNS.map((s, i) => (
                        <SignBars key={s} sign={s} streck={m.streck?.[i]} agent={m.agent?.[i]} />
                      ))}
                    </div>
                  </td>
                  <td>
                    {m.signs ? (
                      <div className="ag-pick">
                        <div className="ag-chips">
                          {SIGNS.map((s, i) => {
                            const rows = m.rowsPerSign?.[i];
                            const on = m.signs.includes(s);
                            return (
                              <span key={s} className={`ag-chip ${on ? 'is-on' : ''} ${rows != null ? 'has-count' : ''}`}
                                title={rows != null ? `${rows} rader med ${s}` : undefined}>
                                {s}{rows != null && <span className="ag-chip-count">{rows}</span>}
                              </span>
                            );
                          })}
                        </div>
                        {m.rowsPerSign == null && <span className="mq-text-12 mq-muted">{PICK_TYPE[m.pickType]}</span>}
                        {m.checkSigns && m.checkSigns !== m.signs && (
                          <span className="mq-text-12 is-warning">Lör: {m.checkSigns}</span>
                        )}
                      </div>
                    ) : <span className="mq-muted">—</span>}
                  </td>
                  <td className="ag-num">
                    {m.outcome
                      ? <span className={hit ? 'is-positive' : 'is-negative'}>{m.outcome} ({m.homeGoals}–{m.awayGoals})</span>
                      : <span className="mq-muted">—</span>}
                  </td>
                  <td>
                    <button
                      type="button"
                      className="mq-btn-icon"
                      aria-expanded={isOpen}
                      aria-label={`${isOpen ? 'Dölj' : 'Visa'} motivering för ${m.home} – ${m.away}`}
                      onClick={(e) => { e.stopPropagation(); toggle(); }}
                    >
                      {isOpen ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
                    </button>
                  </td>
                </tr>
                {isOpen && (
                  <tr className="ag-details-row">
                    <td colSpan={6}><Details match={m} /></td>
                  </tr>
                )}
              </Fragment>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
