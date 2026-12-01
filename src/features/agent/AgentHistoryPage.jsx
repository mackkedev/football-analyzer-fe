import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { getAgentRounds } from '../../services/api';
import { formatDayTime, formatKr, formatP13, historyTotals, playedTotals, runStatus, productText } from './agentFormat';

function Totals({ title, totals, note }) {
  return (
    <section className="ag-stats mq-panel" aria-label={title}>
      <div className="ag-stat"><div className="mq-text-12 mq-muted">{title}</div>
        <div className="ag-stat-value">{totals.rounds} omg.</div>
        {totals.settled < totals.rounds && <div className="mq-text-12 mq-muted">{totals.rounds - totals.settled} ej rättade</div>}
        {note && <div className="mq-text-12 mq-muted">{note}</div>}
      </div>
      <div className="ag-stat"><div className="mq-text-12 mq-muted">Kostnad</div><div className="ag-stat-value">{formatKr(totals.cost)}</div></div>
      <div className="ag-stat"><div className="mq-text-12 mq-muted">Vinst</div><div className="ag-stat-value">{formatKr(totals.winnings)}</div></div>
      <div className="ag-stat">
        <div className="mq-text-12 mq-muted">Netto</div>
        <div className={`ag-stat-value ${totals.net >= 0 ? 'is-positive' : 'is-negative'}`}>{formatKr(totals.net)}</div>
      </div>
    </section>
  );
}

/** Earlier rounds: the agent's coupon and the rows actually played, with the totals over time. */
export default function AgentHistoryPage({ product = 'stryktipset' }) {
  const text = productText(product);
  const [rounds, setRounds] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    getAgentRounds(product).then(setRounds).catch((e) => setError(e?.response?.data?.message || e.message));
  }, [product]);

  return (
    <div className="mq-page ag">
      <div className="mq-main">
        <section className="mq-intro">
          <div className="mq-intro-text">
            <h1 className="mq-h1">Historik</h1>
            <p className="mq-lead">
              Agentens kupong för varje omgång och raderna ni faktiskt lämnade in, rättade mot det officiella resultatet.
            </p>
          </div>
        </section>

        {error && <p className="mq-empty" role="alert">Kunde inte hämta historiken: {error}</p>}
        {!error && rounds === null && <p className="mq-empty">Hämtar historiken…</p>}
        {rounds?.length === 0 && <p className="mq-empty">Inga omgångar än.</p>}

        {rounds?.length > 0 && (
          <>
            <Totals title="Agentens kupong" totals={historyTotals(rounds)} />
            <Totals title="Er inlämnade kupong" totals={playedTotals(rounds)}
              note={playedTotals(rounds).rounds === 0 ? 'Ladda upp er fil på Agent-fliken' : undefined} />

            <div className="ag-table-wrap mq-panel">
              <table className="ag-table">
                <thead>
                  <tr>
                    <th scope="col" rowSpan={2}>Omgång</th><th scope="col" rowSpan={2}>Spelstopp</th>
                    <th scope="colgroup" colSpan={4}>Agentens kupong</th>
                    <th scope="colgroup" colSpan={3}>Er kupong</th>
                    <th scope="col" rowSpan={2}>Agenten</th>
                  </tr>
                  <tr>
                    <th scope="col">Rader</th><th scope="col">Chans 13</th><th scope="col">Rätt</th><th scope="col">Vinst</th>
                    <th scope="col">Rader</th><th scope="col">Rätt</th><th scope="col">Vinst</th>
                  </tr>
                </thead>
                <tbody>
                  {rounds.map((r) => (
                    <tr key={r.id}>
                      <td><Link to={`${text.base}?omgang=${r.id}`}>{r.drawNumber}</Link></td>
                      <td>{formatDayTime(r.spelstopp)}</td>
                      <td className="ag-num">{r.rows ?? '—'}</td>
                      <td className="ag-num">{r.p13 ? formatP13(r.p13).odds : '—'}</td>
                      <td className="ag-num">{r.correct ?? '—'}</td>
                      <td className={`ag-num ${r.winningsSek > 0 ? 'is-positive' : ''}`}>{r.correct != null ? formatKr(r.winningsSek) : '—'}</td>
                      <td className="ag-num">{r.playedRows ?? '—'}</td>
                      <td className="ag-num">{r.playedCorrect ?? '—'}</td>
                      <td className={`ag-num ${r.playedWinningsSek > 0 ? 'is-positive' : ''}`}>
                        {r.playedCorrect != null ? formatKr(r.playedWinningsSek) : '—'}
                      </td>
                      <td>{runStatus(r.latestRunStatus).label}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
