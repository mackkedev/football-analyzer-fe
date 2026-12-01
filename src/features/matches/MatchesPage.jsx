import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { RefreshCw } from 'lucide-react';
import { useSelection } from '../shared/SelectionContext';
import useWeekendMatches from '../shared/useWeekendMatches';
import { orderLeagues } from '../shared/matchData';
import {
  DEFAULT_FILTER, MAX_MATCHES, dayOptions, filterFixtures, groupByLeague, pickInteresting, toggleSelection,
} from './matchSelection';
import FixtureFilters from './FixtureFilters';
import LeagueTable from './LeagueTable';
import SelectedPanel from './SelectedPanel';
import '../shared/matchiq.css';
import './MatchesPage.css';

/**
 * "Lägg till matcher" (/matcher, under the AI-analys tab): the weekend's league matches from the backend with
 * odds, form and AI pre-signal. The selection is shared with /analys.
 */
export default function MatchesPage({ max = MAX_MATCHES }) {
  const { matches, error, reload } = useWeekendMatches();
  const [filter, setFilter] = useState(DEFAULT_FILTER);
  const { selected, setSelected } = useSelection();

  const fixtures = useMemo(() => matches || [], [matches]);
  const days = useMemo(() => dayOptions(fixtures), [fixtures]);
  const leagues = useMemo(() => orderLeagues(fixtures.map((f) => f.league)), [fixtures]);
  const visible = useMemo(() => filterFixtures(fixtures, filter), [fixtures, filter]);
  const groups = useMemo(() => groupByLeague(visible, leagues), [visible, leagues]);
  const selectedFixtures = useMemo(
    () => selected.map((id) => fixtures.find((f) => f.id === id)).filter(Boolean),
    [selected, fixtures],
  );
  const atMax = selected.length >= max;
  const toggle = (id) => setSelected((s) => toggleSelection(s, id, max));

  return (
    <div className="mq-page mqm">
      <div className="mq-main mqm-main">
        <section className="mq-intro">
          <div className="mq-intro-text">
            <h1 className="mq-h1">Lägg till matcher</h1>
            <p className="mq-lead">
              Välj de matcher du vill att AI:n analyserar. Förhandssignalen visar var modellens snabbkoll redan ser en
              skillnad mot oddsen, och datakolumnen visar om form, odds och AI-analys finns för en fullständig
              analys.
            </p>
          </div>
          <div className="mqm-intro-actions">
            <button type="button" className="mqm-btn-secondary" onClick={reload} disabled={matches === null && !error}
                    title="Hämta matcher, odds, form och AI-analyser på nytt">
              <RefreshCw size={14} aria-hidden="true" /> Uppdatera
            </button>
            <button type="button" className="mqm-btn-interesting" disabled={!matches}
                    onClick={() => setSelected((s) => pickInteresting(s, fixtures, max))}>
              Välj alla intressanta
            </button>
          </div>
        </section>

        <FixtureFilters filter={filter} days={days} leagues={leagues}
                        onChange={(patch) => setFilter((f) => ({ ...f, ...patch }))} />

        <div className="mq-columns">
          <section aria-labelledby="matchlista" className="mqm-col-list">
            <div className="mq-row-between mq-baseline">
              <h2 id="matchlista" className="mq-h2">Matcher</h2>
              {matches && <span className="mq-text-13 mq-muted">{visible.length} av {fixtures.length} visas</span>}
            </div>

            {error && (
              <p className="mqm-no-results is-error" role="alert">
                Kunde inte hämta matcherna: {error}{' '}
                <button type="button" className="mqm-link-btn" onClick={reload}>Försök igen</button>
              </p>
            )}
            {!error && matches === null && <p className="mqm-no-results">Hämtar helgens matcher…</p>}
            {matches && fixtures.length === 0 && (
              <p className="mqm-no-results">
                Inga matcher hittades för helgen. Synka matcherna under <Link to="/admin">Admin</Link>.
              </p>
            )}

            {groups.map((g) => (
              <LeagueTable key={g.league} league={g.league} fixtures={g.fixtures} selected={selected} atMax={atMax}
                           onToggle={toggle} />
            ))}

            {groups.length === 0 && fixtures.length > 0 && (
              <p className="mqm-no-results">Inga matcher matchar filtret. Prova en annan dag eller liga.</p>
            )}

            <p className="mq-help">
              <strong className="is-positive">Intressant</strong> = AI:ns sannolikhet ger över 2 % edge mot oddsen i minst
              en marknad. <strong className="mqm-text">Neutral</strong> = marknaden verkar prissätta rätt.{' '}
              <strong className="mqm-text">Okänd</strong> = odds eller AI-analys saknas. Den fullständiga analysen ser du
              när du klickar Analysera.
            </p>
          </section>

          <SelectedPanel fixtures={selectedFixtures} max={max} onRemove={toggle} />
        </div>
      </div>
    </div>
  );
}
