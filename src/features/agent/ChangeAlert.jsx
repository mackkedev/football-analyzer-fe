import { AlertTriangle, Download } from 'lucide-react';
import { agentCouponFileUrl } from '../../services/api';
import { formatDayTime, productText } from './agentFormat';

/** The check before spelstopp: streck that moved more than 5 pp, changed assessments and the re-built coupon. */
export default function ChangeAlert({ check, roundId, product = 'stryktipset' }) {
  const text = productText(product);
  const changes = check?.changes || [];
  if (!changes.length) return null;
  const picks = changes.filter((c) => c.type === 'PICK');
  return (
    <section className="ag-alert" role="status" aria-labelledby="ag-alert-title">
      <div className="ag-alert-head">
        <AlertTriangle size={18} aria-hidden="true" />
        <h2 id="ag-alert-title" className="ag-alert-title">Ändring sedan {text.since}</h2>
        <span className="mq-text-13 mq-muted">Kontroll {formatDayTime(check.createdAt)}</span>
      </div>
      <ul className="ag-list">
        {changes.map((c) => (
          <li key={`${c.matchNo}-${c.type}-${c.message}`}>
            <span className="mq-strong">Match {c.matchNo}:</span>{' '}
            {c.type === 'PICK' ? `Kupongen täcker nu ${c.to} i stället för ${c.from}.` : c.message}
          </li>
        ))}
      </ul>
      <div className="ag-alert-foot">
        <span className="mq-text-14">
          {picks.length > 0
            ? `Förslag: byt till ${text.checkCoupon} (${check.rows} rader) – tecknen har ändrats i ${picks.length} ${picks.length === 1 ? 'match' : 'matcher'}.`
            : 'Tecknen i kupongen står sig, men håll koll på matcherna ovan.'}
        </span>
        {check.strategy && (
          <a className="ag-btn" href={agentCouponFileUrl(roundId, 'CHECK')} download>
            <Download size={16} aria-hidden="true" /> Kupongfil från {text.checkShort}
          </a>
        )}
      </div>
    </section>
  );
}
