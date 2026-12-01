import { EMPTY, formatOdds, matchCount } from '../shared/format';

/** What the analysis can build on: table form for both teams, bookmaker odds and an AI analysis. */
const DATA_BADGES = [
  ['Form', 'form', 'Form saknas — synka formen under Admin'],
  ['Odds', 'odds', 'Odds saknas — synka odds under Admin'],
  ['AI', 'ai', 'AI-analys saknas — kör analysen under Admin'],
];
const SIGNAL_CLASS = { Intressant: 'is-interesting', Neutral: '', Okänd: 'is-unknown' };

/**
 * One league card with its fixtures: odds, data availability, the AI's pre-signal and the select button.
 * @param {{ league: string, fixtures: import('../shared/matchData').WeekendMatch[], selected: string[], atMax: boolean,
 *           onToggle: (id: string) => void }} props
 */
export default function LeagueTable({ league, fixtures, selected, atMax, onToggle }) {
  return (
    <div className="mqm-league">
      <div className="mqm-league-head">
        <h3>{league}</h3>
        <span className="mq-text-13 mq-muted">{matchCount(fixtures.length)}</span>
      </div>
      <div className="mqm-table-scroll">
        <table className="mqm-table">
          <thead>
            <tr>
              <th scope="col" className="mqm-col-kickoff">Avspark</th>
              <th scope="col">Match</th>
              <th scope="col" className="mqm-col-odds">1</th>
              <th scope="col" className="mqm-col-odds">X</th>
              <th scope="col" className="mqm-col-odds">2</th>
              <th scope="col">Data</th>
              <th scope="col">Förhandssignal</th>
              <th scope="col" className="mqm-col-action"><span className="mq-visually-hidden">Välj</span></th>
            </tr>
          </thead>
          <tbody>
            {fixtures.map((f) => {
              const on = selected.includes(f.id);
              const blocked = !on && atMax;
              return (
                <tr key={f.id} className={on ? 'is-selected' : undefined}>
                  <td className="mqm-col-kickoff mq-muted">{f.kickoff}</td>
                  <td className="mq-strong">{f.home} – {f.away}</td>
                  {[0, 1, 2].map((i) => (
                    <td key={i} className="mqm-col-odds">{f.odds ? formatOdds(f.odds[i]) : EMPTY}</td>
                  ))}
                  <td>
                    <span className="mqm-badges">
                      {DATA_BADGES.map(([label, key, missing]) => (
                        <span key={key} className={`mqm-badge ${f.data[key] ? 'is-ok' : 'is-missing'}`}
                              title={f.data[key] ? undefined : missing}>
                          {label}
                        </span>
                      ))}
                    </span>
                  </td>
                  <td>
                    <span className={`mqm-signal ${SIGNAL_CLASS[f.signal] ?? ''}`}
                          title={f.signal === 'Okänd' ? 'Kräver både odds och AI-analys' : undefined}>
                      {f.signal}
                    </span>
                  </td>
                  <td className="mqm-col-action">
                    <button
                      type="button"
                      className={`mqm-btn-select ${on ? 'is-on' : ''} ${blocked ? 'is-blocked' : ''}`}
                      aria-pressed={on}
                      aria-disabled={blocked || undefined}
                      onClick={() => { if (!blocked) onToggle(f.id); }}
                    >
                      {on ? 'Vald' : blocked ? 'Max nått' : 'Välj'}
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
