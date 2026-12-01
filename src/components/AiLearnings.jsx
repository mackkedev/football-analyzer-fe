import { useEffect, useState } from 'react';
import { Brain, ChevronDown, ChevronUp } from 'lucide-react';
import { getStryktipsetLearnings } from '../services/api';
import './AiLearnings.css';

const KIND_LABEL = { PREDICTIONS: 'Tips', COUPON: 'Kupong', PROBABILITIES: 'Sannolikheter' };

function runText(r) {
  if (r.hits == null) return '—';
  if (r.kind === 'COUPON') return `${r.hits} rätt`;
  if (r.kind === 'PROBABILITIES' && r.aiAvgProb != null) {
    const ai = Math.round(r.aiAvgProb * 100), odds = Math.round(r.oddsAvgProb * 100);
    return `${ai} % på rätt utfall (odds ${odds} %)`;
  }
  return `${r.hits}/${r.total} rätt`;
}

function List_({ title, items, className }) {
  if (!items || items.length === 0) return null;
  return (
    <div className={`ail-list ${className || ''}`}>
      <h4>{title}</h4>
      <ul>{items.map((x, i) => <li key={i}>{x}</li>)}</ul>
    </div>
  );
}

/**
 * How the AI did on recent played draws and the lessons it wrote — the same lessons it is shown before
 * its next predictions, coupon and probabilities.
 */
export default function AiLearnings({ product }) {
  const [items, setItems] = useState(null);
  const [open, setOpen] = useState(null);

  useEffect(() => {
    getStryktipsetLearnings(product).then(setItems).catch(() => setItems([]));
  }, [product]);

  if (items == null) return null;

  return (
    <section className="ail card">
      <div className="ail-head">
        <Brain size={18} />
        <h2>AI:ns facit och lärdomar</h2>
      </div>
      {items.length === 0 ? (
        <p className="ail-empty">
          Inga utvärderade omgångar än. När en omgång med sparade AI-tips, kupong eller sannolikheter är spelad
          jämförs de med facit och AI:n skriver lärdomar som den får med sig till nästa omgång.
        </p>
      ) : (
        <>
          <p className="ail-note">
            De här lärdomarna skickas med till AI:n inför nästa omgångs tips, kupong och sannolikheter.
          </p>
          <ul className="ail-draws">
            {items.map((d) => {
              const isOpen = open === d.drawNumber;
              return (
                <li key={d.drawNumber}>
                  <button className="ail-row" onClick={() => setOpen(isOpen ? null : d.drawNumber)}>
                    <span className="ail-draw">Omgång {d.drawNumber}</span>
                    <span className="ail-runs">
                      {d.runs.map((r) => (
                        <span key={r.kind} className="ail-chip" title={r.model || ''}>
                          {KIND_LABEL[r.kind] || r.kind}: {runText(r)}
                        </span>
                      ))}
                    </span>
                    {isOpen ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                  </button>
                  {isOpen && d.lessons && (
                    <div className="ail-detail">
                      {d.lessons.summary && <p>{d.lessons.summary}</p>}
                      <div className="ail-cols">
                        <List_ title="Gick bra" items={d.lessons.whatWentWell} className="ail-good" />
                        <List_ title="Gick dåligt" items={d.lessons.whatWentWrong} className="ail-bad" />
                      </div>
                      <List_ title="Lärdomar till nästa gång" items={d.lessons.lessons} className="ail-lessons" />
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        </>
      )}
    </section>
  );
}
