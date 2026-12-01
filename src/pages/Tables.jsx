import { useEffect, useRef, useState } from 'react';
import { X } from 'lucide-react';
import { getLeagues, getLeagueTable, getLeagueResults, getTeamMatches } from '../services/api';
import LeagueFilter from '../components/LeagueFilter';
import LeagueTable from '../components/LeagueTable';
import RecentMatches from '../components/RecentMatches';
import './Tables.css';

const ROUNDS_SHOWN = 2;

/** Played matches grouped by matchday, most recent round first. */
function groupByRound(matches) {
  const groups = [];
  for (const m of matches) {
    const key = m.gameweekRound ?? '—';
    let g = groups.find((x) => x.round === key);
    if (!g) groups.push(g = { round: key, matches: [] });
    g.matches.push(m);
  }
  return groups;
}

export default function Tables() {
  const [leagues, setLeagues] = useState([]);
  const [leagueId, setLeagueId] = useState(null);
  const [rows, setRows] = useState([]);
  const [results, setResults] = useState([]);
  const [rounds, setRounds] = useState(ROUNDS_SHOWN);
  const [team, setTeam] = useState(null); // { team, matches }
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const teamRef = useRef(null);

  useEffect(() => {
    getLeagues()
      .then((data) => {
        setLeagues(data);
        if (data.length > 0) setLeagueId(data[0].id);
        else setLoading(false);
      })
      .catch(() => {
        setError('Failed to load leagues. Is the backend running?');
        setLoading(false);
      });
  }, []);

  useEffect(() => {
    if (leagueId == null) return;
    setLoading(true);
    setError(null);
    setTeam(null);
    setRounds(ROUNDS_SHOWN);
    Promise.all([getLeagueTable(leagueId), getLeagueResults(leagueId, 120).catch(() => [])])
      .then(([table, played]) => {
        setRows(table);
        setResults(played);
      })
      .catch(() => setError('Failed to load the table.'))
      .finally(() => setLoading(false));
  }, [leagueId]);

  const openTeam = async (t) => {
    setTeam({ team: t, matches: null });
    teamRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    try {
      setTeam({ team: t, matches: await getTeamMatches(t.id, 10) });
    } catch {
      setTeam({ team: t, matches: [] });
    }
  };

  const updated = rows.reduce((latest, r) => (r.updatedAt > latest ? r.updatedAt : latest), '');
  const groups = groupByRound(results);

  return (
    <div className="container">
      <div className="tables-hero">
        <h1 className="tables-title">League Tables</h1>
        <p className="tables-subtitle">
          Standings, home/away records, form and this season's results — the same data the AI analysis is based on.
          {updated && ` Updated ${new Date(updated).toLocaleString('sv-SE', { dateStyle: 'short', timeStyle: 'short' })}.`}
        </p>
      </div>

      <LeagueFilter leagues={leagues} selected={leagueId} onSelect={setLeagueId} showAll={false} />

      {error && <div className="tables-empty">{error}</div>}
      {!error && loading && <div className="skeleton" style={{ height: 500 }} />}
      {!error && !loading && rows.length === 0 && (
        <div className="tables-empty card">
          No table data yet. Run <strong>Sync fixtures</strong> and then <strong>Sync team form</strong> in the Admin panel.
        </div>
      )}
      {!error && !loading && rows.length > 0 && (
        <>
          <div className="card tables-card">
            <LeagueTable rows={rows} onTeamClick={openTeam} highlight={team ? [team.team.id] : []} />
            <p className="tables-note">
              BTTS, O2.5 and 2H+ are worked out from the results stored for this season. Click a team for its matches.
            </p>
          </div>

          <div ref={teamRef}>
            {team && (
              <div className="card tables-card">
                <div className="tables-section-head">
                  <h2>
                    {team.team.logoUrl && <img src={team.team.logoUrl} alt="" />}
                    {team.team.name} — last 10 matches
                  </h2>
                  <button className="tables-close" onClick={() => setTeam(null)} title="Close"><X size={16} /></button>
                </div>
                {team.matches == null
                  ? <div className="skeleton" style={{ height: 200 }} />
                  : <RecentMatches matches={team.matches} teamId={team.team.id} />}
              </div>
            )}
          </div>

          <div className="card tables-card">
            <div className="tables-section-head"><h2>Latest results</h2></div>
            {groups.length === 0 && (
              <p className="tables-note">No results stored yet — run <strong>Sync fixtures</strong>.</p>
            )}
            {groups.slice(0, rounds).map((g) => (
              <div key={g.round} className="tables-round">
                <h3>Matchday {g.round}</h3>
                <RecentMatches matches={g.matches} />
              </div>
            ))}
            {groups.length > rounds && (
              <button className="tables-more" onClick={() => setRounds((n) => n + 3)}>
                Show earlier matchdays
              </button>
            )}
          </div>
        </>
      )}
    </div>
  );
}
