import { formatPercent0 } from '../shared/format';
import { fmt } from '../shared/format';

function SignCard({ item, tone }) {
  return (
    <li className={`ag-value-card is-${tone}`}>
      <div className="mq-row-between mq-baseline mq-gap-8">
        <span className="mq-strong">{item.matchNo}. {item.match}</span>
        <span className={`ag-chip is-on is-${tone}`}>{item.sign}</span>
      </div>
      <div className="mq-text-13">
        Agenten {formatPercent0(item.probability)} · streck {formatPercent0(item.streck)} ·{' '}
        <span className={tone === 'under' ? 'is-positive' : 'is-negative'}>kvot {fmt(item.valueRatio, 2)}</span>
      </div>
      {item.note && <div className="mq-text-13 mq-muted">{item.note}</div>}
    </li>
  );
}

/** "Veckans värde": the most understreckade signs and the most överstreckade favourites, plus the watchlist. */
export default function ValueCards({ system }) {
  const best = system?.bestValue || [];
  const over = system?.overstreckade || [];
  const watch = system?.watchlist || [];
  if (!best.length && !over.length && !watch.length) return null;
  return (
    <section aria-labelledby="ag-value" className="ag-value">
      <h2 id="ag-value" className="mq-h2">Veckans värde</h2>
      <div className="ag-value-grid">
        <div className="mq-stack-8">
          <h3 className="ag-h3">Mest understreckat</h3>
          {best.length ? <ul className="ag-value-list">{best.map((i) => <SignCard key={`${i.matchNo}${i.sign}`} item={i} tone="under" />)}</ul>
            : <p className="mq-help">Inga tydligt understreckade tecken.</p>}
        </div>
        <div className="mq-stack-8">
          <h3 className="ag-h3">Mest överstreckade favoriter</h3>
          {over.length ? <ul className="ag-value-list">{over.map((i) => <SignCard key={`${i.matchNo}${i.sign}`} item={i} tone="over" />)}</ul>
            : <p className="mq-help">Inga tydligt överstreckade favoriter.</p>}
        </div>
        {watch.length > 0 && (
          <div className="mq-stack-8">
            <h3 className="ag-h3">Håll koll på</h3>
            <ul className="ag-value-list">
              {watch.map((w) => (
                <li key={`${w.matchNo}-${w.note}`} className="ag-value-card">
                  <span className="mq-strong">{w.matchNo}. {w.match}</span>
                  <span className="mq-text-13 mq-muted">{w.note}</span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </section>
  );
}
