import { Link } from 'react-router-dom';
import { matchCount } from '../shared/format';
import { partialDataText } from './matchSelection';

/**
 * "Valda matcher": the picked fixtures in pick order, the incomplete-data warning and the analyse CTA.
 * @param {{ fixtures: import('../shared/matchData').WeekendMatch[], max: number, onRemove: (id: string) => void }} props
 */
export default function SelectedPanel({ fixtures, max, onRemove }) {
  const atMax = fixtures.length >= max;
  const partial = partialDataText(fixtures);

  return (
    <aside aria-labelledby="valda" className="mqm-col-selected mq-panel">
      <div className="mq-row-between mq-baseline">
        <h2 id="valda" className="mq-h2">Valda matcher</h2>
        <span className={`mqm-count ${atMax ? 'is-max' : ''}`}>{fixtures.length} av {max}</span>
      </div>

      {fixtures.length > 0 ? (
        <ul className="mqm-selected-list">
          {fixtures.map((f) => (
            <li key={f.id}>
              <div className="mqm-selected-text">
                <span className="mq-text-12 mq-muted">{f.league} · {f.kickoff}</span>
                <span className="mq-strong mq-text-14">{f.home} – {f.away}</span>
              </div>
              <button type="button" aria-label="Ta bort matchen" className="mq-btn-icon" onClick={() => onRemove(f.id)}>
                <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor"
                     strokeWidth="2" strokeLinecap="round">
                  <path d="M6 6l12 12M18 6L6 18" />
                </svg>
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mq-empty">Inga matcher valda ännu. Välj i listan eller klicka "Välj alla intressanta".</p>
      )}

      {partial && <p className="mqm-partial">{partial}</p>}

      {fixtures.length > 0
        ? <Link to="/analys" className="mq-btn-primary">Analysera {matchCount(fixtures.length)}</Link>
        : <span className="mqm-cta-disabled" aria-disabled="true">Analysera</span>}

      <p className="mq-text-12 mq-muted mq-m0">Färre matcher ger en skarpare analys. Kvalitet före kvantitet.</p>
    </aside>
  );
}
