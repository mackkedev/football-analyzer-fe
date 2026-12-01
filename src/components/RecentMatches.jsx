import { Link } from 'react-router-dom';
import './RecentMatches.css';

const shortDate = (iso) =>
  new Date(iso).toLocaleDateString('sv-SE', { day: 'numeric', month: 'short' });

/** W / D / L for `teamId` in a played match, or null when the team didn't play in it. */
export function outcomeFor(match, teamId) {
  const r = match.result;
  if (!r || teamId == null) return null;
  const home = match.homeTeam.id === teamId;
  if (!home && match.awayTeam.id !== teamId) return null;
  if (r.homeGoalsTotal === r.awayGoalsTotal) return 'D';
  return (r.homeGoalsTotal > r.awayGoalsTotal) === home ? 'W' : 'L';
}

/**
 * Played matches with score. With `teamId` each row gets a W/D/L badge for that team and its name is bold;
 * `compact` drops the date and half-time score (for narrow columns).
 */
export default function RecentMatches({ matches, teamId, compact = false, emptyText = 'No played matches stored.' }) {
  if (!matches || matches.length === 0) return <p className="rm-empty">{emptyText}</p>;

  return (
    <ul className={`rm ${compact ? 'rm-compact' : ''}`}>
      {matches.map((m) => {
        const o = outcomeFor(m, teamId);
        const r = m.result;
        const ht = r && r.homeGoals1stHalf != null ? `(${r.homeGoals1stHalf}-${r.awayGoals1stHalf})` : '';
        return (
          <li key={m.id}>
            <Link to={`/match/${m.id}`} className="rm-row">
              {!compact && <span className="rm-date">{shortDate(m.kickoffTime)}</span>}
              {o && <span className={`form-badge form-${o.toLowerCase()}`}>{o}</span>}
              <span className={`rm-team rm-home ${m.homeTeam.id === teamId ? 'rm-focus' : ''}`}>
                {m.homeTeam.shortName && compact ? m.homeTeam.shortName : m.homeTeam.name}
              </span>
              <span className="rm-score">
                {r ? `${r.homeGoalsTotal}–${r.awayGoalsTotal}` : '–'}
              </span>
              <span className={`rm-team rm-away ${m.awayTeam.id === teamId ? 'rm-focus' : ''}`}>
                {m.awayTeam.shortName && compact ? m.awayTeam.shortName : m.awayTeam.name}
              </span>
              {!compact && <span className="rm-ht" title="Half-time">{ht}</span>}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
