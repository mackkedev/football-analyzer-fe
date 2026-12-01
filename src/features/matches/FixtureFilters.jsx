import { ALL_LEAGUES } from './matchSelection';

function Chip({ on, onClick, children }) {
  return (
    <button type="button" className={`mqm-chip ${on ? 'is-on' : ''}`} aria-pressed={on} onClick={onClick}>
      {children}
    </button>
  );
}

/**
 * Day, league, team search and "Bara full data".
 * @param {{ filter: import('./matchSelection').FixtureFilter, days: { id: string, label: string }[],
 *           leagues: string[], onChange: (patch: object) => void }} props
 */
export default function FixtureFilters({ filter, days, leagues, onChange }) {
  return (
    <section aria-label="Filter" className="mqm-filters mq-panel">
      <div className="mqm-filter-group">
        <span className="mqm-filter-label">Dag</span>
        <div className="mqm-chips">
          {days.map((d) => (
            <Chip key={d.id} on={filter.day === d.id} onClick={() => onChange({ day: d.id })}>{d.label}</Chip>
          ))}
        </div>
      </div>
      <div className="mqm-filter-group">
        <span className="mqm-filter-label">Liga</span>
        <div className="mqm-chips">
          {[ALL_LEAGUES, ...leagues].map((l) => (
            <Chip key={l} on={filter.league === l} onClick={() => onChange({ league: l })}>{l}</Chip>
          ))}
        </div>
      </div>
      <div className="mqm-filter-group mqm-search">
        <label htmlFor="sok" className="mqm-filter-label">Sök lag</label>
        <input id="sok" type="search" placeholder="t.ex. Arsenal" value={filter.query}
               onChange={(e) => onChange({ query: e.target.value })} />
      </div>
      <button type="button" className={`mqm-full-toggle ${filter.onlyFull ? 'is-on' : ''}`} aria-pressed={filter.onlyFull}
              onClick={() => onChange({ onlyFull: !filter.onlyFull })}>
        <span className="mqm-checkbox">
          <svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor"
               strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
            <path d="M5 12l5 5L19 7" />
          </svg>
        </span>
        Bara full data
      </button>
    </section>
  );
}
