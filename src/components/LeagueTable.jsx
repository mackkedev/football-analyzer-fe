import { useState } from 'react';
import './LeagueTable.css';

const VIEWS = [
  { key: 'total', label: 'Total' },
  { key: 'home', label: 'Home' },
  { key: 'away', label: 'Away' },
];

/** W/D/L/points for the chosen view. Home/away have no goal split in the data, so only results. */
export function record(row, view) {
  if (view === 'home') {
    const w = row.homeWins ?? 0, d = row.homeDraws ?? 0, l = row.homeLosses ?? 0;
    return { played: w + d + l, w, d, l, points: 3 * w + d };
  }
  if (view === 'away') {
    const w = row.awayWins ?? 0, d = row.awayDraws ?? 0, l = row.awayLosses ?? 0;
    return { played: w + d + l, w, d, l, points: 3 * w + d };
  }
  return { played: row.played ?? 0, w: row.wins ?? 0, d: row.draws ?? 0, l: row.losses ?? 0, points: row.points ?? 0 };
}

/** Last five results as coloured badges, in the order football-data.org gives them. */
export function FormBadges({ form }) {
  if (!form) return <span className="lt-muted">—</span>;
  return (
    <span className="form-badges" title="Last 5 matches (from football-data.org)">
      {form.split('').map((r, i) => (
        <span key={i} className={`form-badge form-${r.toLowerCase()}`}>{r}</span>
      ))}
    </span>
  );
}

const fmt = (v) => (v == null ? '—' : Number(v).toFixed(2));
const signed = (v) => (v > 0 ? `+${v}` : `${v}`);
export const pctText = (v) => (v == null ? '—' : `${Math.round(Number(v))}%`);

/**
 * League standings with a Total / Home / Away switch.
 * `highlight` = team ids to mark (e.g. the two teams of a match); `onTeamClick(team)` makes names clickable.
 */
export default function LeagueTable({ rows, highlight = [], onTeamClick }) {
  const [view, setView] = useState('total');

  const sorted = view === 'total'
    ? rows
    : [...rows].sort((a, b) => {
      const ra = record(a, view), rb = record(b, view);
      return rb.points - ra.points || (rb.w - ra.w) || (a.position ?? 99) - (b.position ?? 99);
    });

  return (
    <div className="league-table">
      <div className="lt-views">
        {VIEWS.map((v) => (
          <button key={v.key} className={view === v.key ? 'active' : ''} onClick={() => setView(v.key)}>
            {v.label}
          </button>
        ))}
        {view !== 'total' && (
          <span className="lt-note">Sorted by {view} points. Goals aren't split home/away in the data.</span>
        )}
      </div>

      <div className="lt-wrap">
        <table className="lt">
          <thead>
            <tr>
              <th className="lt-pos">#</th>
              <th className="lt-team">Team</th>
              <th title="Played">P</th>
              <th title="Won">W</th>
              <th title="Drawn">D</th>
              <th title="Lost">L</th>
              {view === 'total' && <>
                <th title="Goals for – against">Goals</th>
                <th title="Goal difference">GD</th>
              </>}
              <th title="Points">Pts</th>
              <th className="lt-form">Form</th>
              {view === 'total' && <>
                <th title="Home record (W-D-L)">Home</th>
                <th title="Away record (W-D-L)">Away</th>
                <th title="Average goals scored / conceded per match">Avg goals</th>
                <th title="Both teams scored — share of this season's matches">BTTS</th>
                <th title="Over 2.5 goals — share of this season's matches">O2.5</th>
                <th title="More goals in the 2nd half than the 1st — share of this season's matches">2H+</th>
              </>}
            </tr>
          </thead>
          <tbody>
            {sorted.map((row, i) => {
              const r = record(row, view);
              return (
                <tr key={row.team.id} className={highlight.includes(row.team.id) ? 'lt-highlight' : ''}>
                  <td className="lt-pos">{view === 'total' ? row.position : i + 1}</td>
                  <td className="lt-team">
                    {row.team.logoUrl && <img src={row.team.logoUrl} alt="" />}
                    {onTeamClick
                      ? <button className="lt-team-btn" onClick={() => onTeamClick(row.team)}
                                title="Show the team's matches">{row.team.name}</button>
                      : <span>{row.team.name}</span>}
                  </td>
                  <td>{r.played}</td>
                  <td>{r.w}</td>
                  <td>{r.d}</td>
                  <td>{r.l}</td>
                  {view === 'total' && <>
                    <td>{row.goalsScored}–{row.goalsConceded}</td>
                    <td className={row.goalDifference > 0 ? 'lt-pos-gd' : row.goalDifference < 0 ? 'lt-neg-gd' : ''}>
                      {signed(row.goalDifference)}
                    </td>
                  </>}
                  <td className="lt-pts">{r.points}</td>
                  <td className="lt-form"><FormBadges form={row.last5Form} /></td>
                  {view === 'total' && <>
                    <td className="lt-rec">{row.homeWins}-{row.homeDraws}-{row.homeLosses}</td>
                    <td className="lt-rec">{row.awayWins}-{row.awayDraws}-{row.awayLosses}</td>
                    <td className="lt-rec">{fmt(row.avgGoalsScored)} / {fmt(row.avgGoalsConceded)}</td>
                    <td className="lt-rec">{pctText(row.bttsPct)}</td>
                    <td className="lt-rec">{pctText(row.over25Pct)}</td>
                    <td className="lt-rec">{pctText(row.moreGoals2ndHalfPct)}</td>
                  </>}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
