import { EMPTY, formatOdds, formatPercent1, formatSigned } from './analysisMath';

/** The coupon: picks, totals against the target odds, advice and suggested stake. */
export default function CouponPanel({ picks, summary, targetOdds, onRemove }) {
  const { hasPicks, totalOdds, prob, breakEven, ev, stake, status } = summary;
  const evClass = !hasPicks ? '' : ev > 0 ? 'is-positive' : 'is-negative';

  return (
    <aside aria-labelledby="kupong" className="aip-col-coupon mq-panel aip-panel-coupon">
      <div className="mq-row-between mq-baseline">
        <h2 id="kupong" className="mq-h2">Kupong</h2>
        <span className="mq-text-13 mq-muted">Målodds {formatOdds(targetOdds)}</span>
      </div>

      {hasPicks ? (
        <ul className="aip-picks">
          {picks.map((p) => (
            <li key={p.matchId} className="aip-pick">
              <div className="aip-pick-text">
                <span className="mq-text-12 mq-muted">{p.match}</span>
                <span className="mq-strong mq-text-14">{p.market.label}: {p.market.pick}</span>
              </div>
              <div className="aip-pick-right">
                <span className="mq-strong">{formatOdds(p.market.odds)}</span>
                <button type="button" aria-label="Ta bort spelet" className="mq-btn-icon" onClick={() => onRemove(p.matchId)}>
                  <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor"
                       strokeWidth="2" strokeLinecap="round">
                    <path d="M6 6l12 12M18 6L6 18" />
                  </svg>
                </button>
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mq-empty">Lägg till spel från analysen för att bygga kupongen.</p>
      )}

      <div className="aip-totals">
        <div className="aip-total">
          <div className="aip-total-label">Totalodds</div>
          <div className="aip-total-value">{hasPicks ? formatOdds(totalOdds) : EMPTY}</div>
        </div>
        <div className="aip-total">
          <div className="aip-total-label">AI: chans att gå in</div>
          <div className="aip-total-value">{hasPicks ? formatPercent1(prob) : EMPTY}</div>
        </div>
        <div className="aip-total">
          <div className="aip-total-label">Krävs för break-even</div>
          <div className="aip-total-value is-small">{hasPicks ? formatPercent1(breakEven) : EMPTY}</div>
        </div>
        <div className="aip-total">
          <div className="aip-total-label">Väntevärde</div>
          <div className={`aip-total-value is-ev ${evClass}`}>{hasPicks ? formatSigned(ev) : EMPTY}</div>
        </div>
      </div>

      <div className={`aip-status ${status.ok ? 'is-ok' : 'is-bad'}`} role="status">{status.text}</div>

      <div className="aip-stake">
        <span className="mq-text-12 mq-muted">Föreslagen insats (¼-Kelly)</span>
        <span className="mq-strong">{formatPercent1(stake)} av spelbudgeten</span>
        <span className="mq-text-12 mq-muted">Aldrig hela banken på en kupong.</span>
      </div>

      {/* Does nothing yet — saving and following up coupons comes with the API */}
      <button type="button" className="mq-btn-primary">Spara kupong och följ upp</button>
      <p className="mq-text-12 mq-muted mq-m0">
        Sannolikheten antar att spelen är oberoende. Spel från samma match räknas inte ihop.
      </p>
    </aside>
  );
}
