import { Link } from 'react-router-dom';
import { EMPTY, bestEdge, formatSigned } from './analysisMath';

/**
 * "Dina valda matcher": one card per selected match, in pick order. Clicking a card opens its analysis.
 * @param {{ matches: import('../shared/matchData').WeekendMatch[], activeId?: string,
 *           coupon: Record<string, number>, onSelect: (id: string) => void }} props
 */
export default function MatchList({ matches, activeId, coupon, onSelect }) {
  return (
    <section aria-labelledby="valda" className="aip-col-matches">
      <div className="mq-row-between">
        <h2 id="valda" className="mq-h2">Dina valda matcher</h2>
        <Link to="/matcher" className="aip-btn-dashed">+ Lägg till</Link>
      </div>
      {matches.length === 0 && (
        <p className="mq-empty">Inga matcher valda. Klicka "+ Lägg till" för att välja helgens matcher.</p>
      )}
      {matches.map((m) => {
        const best = bestEdge(m);
        const selected = m.id === activeId;
        return (
          <button
            key={m.id}
            type="button"
            className={`aip-match-card ${selected ? 'is-selected' : ''}`}
            aria-pressed={selected}
            onClick={() => onSelect(m.id)}
          >
            <div className="aip-match-card-meta"><span>{m.league}</span><span>{m.kickoff}</span></div>
            <div className="aip-match-card-teams">{m.home} – {m.away}</div>
            <div className="mq-row-between mq-gap-8">
              {best == null
                ? <span className="aip-best-edge mq-muted" title="Kräver både odds och AI-analys">Bästa edge {EMPTY}</span>
                : (
                  <span className={`aip-best-edge ${best > 0.02 ? 'is-positive' : 'is-negative'}`}>
                    Bästa edge {formatSigned(best)}
                  </span>
                )}
              {coupon[m.id] !== undefined && <span className="aip-in-coupon">I kupongen</span>}
            </div>
          </button>
        );
      })}
    </section>
  );
}
