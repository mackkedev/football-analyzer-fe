import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { getAgentLessons, getPublicBias } from '../../services/api';
import { fmt } from '../shared/format';
import { formatDayTime, productText } from './agentFormat';

/** Streck vs how often the signs actually came in, one bar pair per group. */
function BiasRows({ groups }) {
  return (
    <ul className="ag-bias">
      {groups.filter((g) => g.signs > 0).map((g) => (
        <li key={g.label} className="ag-bias-row">
          <span className="ag-bias-label">{g.label}</span>
          <span className="ag-bias-bars" aria-hidden="true">
            <span className="ag-bar"><span className="ag-bar-fill is-streck" style={{ width: `${g.streckPct}%` }} /></span>
            <span className="ag-bar"><span className={`ag-bar-fill ${g.edgePp >= 0 ? 'is-under' : 'is-over'}`} style={{ width: `${g.actualPct}%` }} /></span>
          </span>
          <span className="ag-bias-nums">
            {fmt(g.streckPct, 1)} % streckat · {fmt(g.actualPct, 1)} % gick in ·{' '}
            <span className={g.edgePp >= 0 ? 'is-positive' : 'is-negative'}>{g.edgePp >= 0 ? '+' : '−'}{fmt(Math.abs(g.edgePp), 1)} pe</span>
          </span>
          <span className="mq-text-12 mq-muted ag-bias-n">{g.signs} tecken</span>
        </li>
      ))}
    </ul>
  );
}

/** What the agent has learnt: its post-mortems and where Svenska folket is historically wrong. */
export default function AgentLessonsPage({ product = 'stryktipset' }) {
  const text = productText(product);
  const [lessons, setLessons] = useState(null);
  const [bias, setBias] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    Promise.all([getAgentLessons(product), getPublicBias(product)])
      .then(([l, b]) => { setLessons(l); setBias(b); })
      .catch((e) => setError(e?.response?.data?.message || e.message));
  }, [product]);

  return (
    <div className="mq-page ag">
      <div className="mq-main">
        <section className="mq-intro">
          <div className="mq-intro-text">
            <h1 className="mq-h1">Lärdomar</h1>
            <p className="mq-lead">
              Efter varje omgång skriver agenten en efteranalys av sin kupong. Den och statistiken nedan läser agenten
              innan nästa analys.
            </p>
          </div>
        </section>

        {error && <p className="mq-empty" role="alert">Kunde inte hämta lärdomarna: {error}</p>}
        {!error && lessons === null && <p className="mq-empty">Hämtar…</p>}

        {bias && bias.matches > 0 && (
          <section className="ag-value mq-panel ag-pad" aria-labelledby="ag-bias-title">
            <h2 id="ag-bias-title" className="mq-h2">Där Svenska folket gör fel</h2>
            <p className="mq-help">
              {bias.matches.toLocaleString('sv-SE')} avgjorda matcher. Övre stapeln: hur mycket tecknen streckades.
              Undre: hur ofta de gick in. Grönt = understreckat (värde), rött = överstreckat.
            </p>
            <h3 className="ag-h3">Per strecknivå</h3>
            <BiasRows groups={bias.byStreck} />
            <h3 className="ag-h3">Favoriter</h3>
            <BiasRows groups={bias.favourites} />
            <h3 className="ag-h3">Per tecken</h3>
            <BiasRows groups={bias.bySign} />
          </section>
        )}

        {lessons?.length === 0 && <p className="mq-empty">Inga efteranalyser än – de skrivs när en omgång rättas.</p>}
        {lessons?.map((l) => (
          <section key={l.drawId} className="ag-lesson mq-panel" aria-label={`Omgång ${l.drawNumber}`}>
            <div className="mq-row-between mq-baseline mq-gap-8">
              <h2 className="mq-h2"><Link to={`${text.base}?omgang=${l.drawId}`}>Omgång {l.drawNumber}</Link></h2>
              <span className="mq-text-12 mq-muted">{formatDayTime(l.createdAt)} · {l.model}</span>
            </div>
            <p className="mq-m0">{l.summary}</p>
            <div className="ag-lesson-grid">
              {[['Där folket hade fel', l.publicMistakes], ['Agentens misstag', l.ownMistakes],
                ['Tas med till nästa kupong', l.lessons]].map(([title, items]) => (
                <div key={title} className="mq-stack-4">
                  <h3 className="ag-h3">{title}</h3>
                  {items?.length ? <ul className="ag-list">{items.map((t) => <li key={t}>{t}</li>)}</ul>
                    : <p className="mq-help">Inget att notera.</p>}
                </div>
              ))}
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}
