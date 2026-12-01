import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Download, Play, RefreshCw, Upload } from 'lucide-react';
import {
  agentCouponFileUrl, getAgentLatestRound, getAgentRound, importAgentStreck, startAgentRun, uploadPlayedCoupon,
} from '../../services/api';
import { formatPercent1 } from '../shared/format';
import AgentMatchTable from './AgentMatchTable';
import ValueCards from './ValueCards';
import ChangeAlert from './ChangeAlert';
import {
  STRATEGY, formatDayTime, formatKr, formatNextRun, formatP13, formatPayout, formatSpelstopp, payoutRange,
  productText, runKindLabel, runStatus,
} from './agentFormat';

const POLL_MS = 2500;

function errorMessage(err) {
  return err?.response?.data?.message || err?.message || 'Okänt fel';
}

function Stat({ label, children, sub }) {
  return (
    <div className="ag-stat">
      <div className="mq-text-12 mq-muted">{label}</div>
      <div className="ag-stat-value">{children}</div>
      {sub && <div className="mq-text-12 mq-muted">{sub}</div>}
    </div>
  );
}

/** The agent's frame and the best rows of the coupon. */
function CouponFrame({ system }) {
  return (
    <section className="ag-frame mq-panel" aria-labelledby="ag-frame-title">
      <div className="ag-frame-head">
        <h2 id="ag-frame-title" className="mq-h2">Agentens kupong</h2>
        <span className="mq-text-13 mq-muted">{STRATEGY[system.strategy] || system.strategy}</span>
      </div>
      {system.couponReason && <p className="mq-m0 mq-text-14">{system.couponReason}</p>}
      <dl className="ag-facts ag-frame-facts">
        <dt>Utdelningsgolv</dt><dd>{formatPayout(system.payoutFloor)} per rad</dd>
        <dt>Spikar</dt><dd>{system.spikes || 'inga'}</dd>
        <dt>Rödmarkerade</dt><dd>{system.excluded || 'inga'}</dd>
        <dt>Ensam om 13</dt><dd>{system.soloP13 ? formatP13(system.soloP13).odds : '—'}</dd>
        <dt>Omsättning</dt><dd>{formatPayout(system.netSaleUsed)}</dd>
      </dl>
      {system.topRows?.length > 0 && (
        <details className="ag-more">
          <summary>De {system.topRows.length} högst rankade raderna av {system.rows}</summary>
          <div className="ag-table-wrap">
            <table className="ag-table ag-rows-table">
              <thead>
                <tr><th scope="col">#</th><th scope="col">Rad</th><th scope="col">Chans</th>
                  <th scope="col">Beräknad utdelning</th><th scope="col">Ensam</th></tr>
              </thead>
              <tbody>
                {system.topRows.map((r) => (
                  <tr key={r.seq}>
                    <td className="ag-num">{r.seq}</td>
                    <td className="ag-num ag-row-signs">{r.signs}</td>
                    <td className="ag-num">{formatP13(r.probability).odds}</td>
                    <td className="ag-num">{formatPayout(r.estPayout)}</td>
                    <td className="ag-num">{formatPercent1(r.aloneChance)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </details>
      )}
      <p className="mq-help">
        Beräknad utdelning förutsätter att folkets rader är oberoende mellan matcherna. Ovanliga rader kan betala
        mindre än beräknat, så se intervallet som en riktning, inte ett löfte.
      </p>
    </section>
  );
}

/** Upload the rows actually submitted to Svenska Spel. */
function PlayedUpload({ roundId, played, onUploaded, settleDay }) {
  const input = useRef(null);
  const [message, setMessage] = useState(null);
  const latest = played?.[0];

  const upload = async (file) => {
    if (!file) return;
    try {
      const res = await uploadPlayedCoupon(roundId, file.name, await file.text());
      setMessage({ ok: true, text: `${res.rows} rader sparade.` });
      onUploaded();
    } catch (err) {
      setMessage({ ok: false, text: errorMessage(err) });
    } finally {
      if (input.current) input.current.value = '';
    }
  };

  return (
    <section className="ag-played mq-panel" aria-labelledby="ag-played-title">
      <div className="mq-stack-4">
        <h2 id="ag-played-title" className="mq-h2">Er inlämnade kupong</h2>
        {latest ? (
          <p className="mq-m0 mq-text-14">
            {latest.fileName || 'Uppladdad fil'} · {latest.rows} rader · {formatKr(latest.rows)}
            {latest.correct != null && (
              <> · <span className="mq-strong">{latest.correct} rätt</span>, vinst{' '}
                <span className={latest.winningsSek > 0 ? 'is-positive' : ''}>{formatKr(latest.winningsSek)}</span></>
            )}
          </p>
        ) : (
          <p className="mq-help">
            Ladda upp filen ni skickade till Svenska Spel, så rättas den på {settleDay} bredvid agentens kupong.
            Agenten lär sig bara av sin egen kupong.
          </p>
        )}
        {message && <span className={`mq-text-13 ${message.ok ? 'is-positive' : 'is-negative'}`}>{message.text}</span>}
      </div>
      <input ref={input} type="file" accept=".txt,.csv,text/plain" className="mq-visually-hidden" id="ag-played-file"
        onChange={(e) => upload(e.target.files?.[0])} />
      <label htmlFor="ag-played-file" className="ag-btn">
        <Upload size={16} aria-hidden="true" /> {latest ? 'Byt fil' : 'Ladda upp'}
      </label>
    </section>
  );
}

/** The agent's own post-mortem of this round. */
function RoundLesson({ lesson }) {
  if (!lesson) return null;
  return (
    <section className="ag-lesson mq-panel" aria-labelledby="ag-lesson-title">
      <h2 id="ag-lesson-title" className="mq-h2">Agentens efteranalys</h2>
      <p className="mq-m0">{lesson.summary}</p>
      <div className="ag-lesson-grid">
        {[['Där folket hade fel', lesson.publicMistakes], ['Agentens misstag', lesson.ownMistakes],
          ['Tas med till nästa kupong', lesson.lessons]].map(([title, items]) => (
          <div key={title} className="mq-stack-4">
            <h3 className="ag-h3">{title}</h3>
            {items?.length ? <ul className="ag-list">{items.map((t) => <li key={t}>{t}</li>)}</ul>
              : <p className="mq-help">Inget att notera.</p>}
          </div>
        ))}
      </div>
    </section>
  );
}

function StreckImport({ roundId, onImported }) {
  const [csv, setCsv] = useState('');
  const [message, setMessage] = useState(null);
  const submit = async (e) => {
    e.preventDefault();
    try {
      const res = await importAgentStreck(roundId, csv);
      setMessage({ ok: true, text: res.message });
      setCsv('');
      onImported();
    } catch (err) {
      setMessage({ ok: false, text: errorMessage(err) });
    }
  };
  return (
    <details className="ag-more">
      <summary>Importera streck manuellt (CSV)</summary>
      <form className="mq-stack-8" onSubmit={submit}>
        <label htmlFor="ag-csv" className="mq-help">En rad per match: <code>nr;1;X;2</code>, till exempel <code>1;72;18;10</code>. Används vid nästa körning.</label>
        <textarea id="ag-csv" className="ag-textarea" rows={6} value={csv} onChange={(e) => setCsv(e.target.value)} />
        <div className="mq-row-between mq-gap-8">
          <button type="submit" className="ag-btn" disabled={!csv.trim()}>Importera</button>
          {message && <span className={`mq-text-13 ${message.ok ? 'is-positive' : 'is-negative'}`}>{message.text}</span>}
        </div>
      </form>
    </details>
  );
}

/**
 * /stryktipset and /europatipset: the agent's reduced coupon for the product's round this week, its reasoning and
 * its post-mortem.
 */
export default function AgentPage({ product = 'stryktipset' }) {
  const text = productText(product);
  const [params] = useSearchParams();
  const roundParam = params.get('omgang');
  const [round, setRound] = useState(undefined); // undefined = loading, null = no round yet
  const [error, setError] = useState(null);
  const [notice, setNotice] = useState(null);
  const [starting, setStarting] = useState(false);
  const timer = useRef(null);

  const load = useCallback(async () => {
    try {
      const data = roundParam ? await getAgentRound(roundParam) : await getAgentLatestRound(product);
      setRound(data);
      setError(null);
    } catch (err) {
      if (err?.response?.status === 404) {
        setRound(null);
        setError(null);
      } else {
        setError(errorMessage(err));
      }
    }
  }, [roundParam, product]);

  useEffect(() => { load(); }, [load]);

  // Poll while a run is going on
  const running = round?.latestRun?.status === 'RUNNING';
  useEffect(() => {
    if (!running) return undefined;
    timer.current = setTimeout(load, POLL_MS);
    return () => clearTimeout(timer.current);
  }, [running, round, load]);

  const start = async (kind) => {
    setStarting(true);
    setNotice(null);
    try {
      await startAgentRun(round?.id ?? 'current', kind, product);
      await load();
    } catch (err) {
      setNotice({ ok: false, text: errorMessage(err) });
    } finally {
      setStarting(false);
    }
  };

  const system = round?.system;
  const run = round?.latestRun;
  const status = runStatus(run?.status);
  const p13 = formatP13(system?.p13);
  const legacy = system && !system.strategy; // coupon from before reduced rows
  const next = round?.nextRuns || {};
  const fullAt = formatNextRun(next.full);
  const checkAt = formatNextRun(next.check);
  const settleAt = formatNextRun(next.settle);

  return (
    <div className="mq-page ag">
      <div className="mq-main">
        <section className="mq-intro">
          <div className="mq-intro-text">
            <h1 className="mq-h1">{text.name}-agenten</h1>
            <p className="mq-lead">
              Agenten letar tecken där Svenska folket gör fel och bygger en reducerad kupong på
              {' '}{round?.budgetSek ?? (product === 'europatipset' ? 192 : 512)} rader som siktar på höga utdelningar.
              {product === 'europatipset' && ' Bara helgomgången spelas, inte midveckoomgångarna.'}
              {fullAt && checkAt && settleAt
                ? ` Nästa analys ${fullAt}, kontroll ${checkAt}, rättning och efteranalys ${settleAt}`
                : ' Analys, kontroll före spelstopp och rättning med efteranalys sker automatiskt'}
              {' '}– lärdomarna tas med till nästa omgång. Agenten lägger aldrig spel.
            </p>
          </div>
        </section>

        {error && (
          <p className="mq-empty" role="alert">
            Kunde inte hämta omgången: {error}{' '}
            <button type="button" className="ag-link-btn" onClick={load}>Försök igen</button>
          </p>
        )}
        {round === undefined && !error && <p className="mq-empty">Hämtar omgången…</p>}

        {round === null && (
          <div className="mq-empty ag-empty">
            <p className="mq-m0">
              {product === 'europatipset'
                ? 'Ingen öppen helgomgång av Europatipset hittades. Kör analysen för att hämta veckans kupong från Svenska Spel.'
                : 'Agenten har inte kört än. Starta en analys av veckans omgång.'}
            </p>
            <button type="button" className="mq-btn-primary ag-btn-primary" onClick={() => start('FULL')} disabled={starting}>
              <Play size={16} aria-hidden="true" /> Kör analysen
            </button>
            {notice && <p className={`mq-text-13 ${notice.ok ? 'is-positive' : 'is-negative'}`}>{notice.text}</p>}
          </div>
        )}

        {round && (
          <>
            {round.simulated && (
              <p className="ag-sim mq-text-13">
                Simulerad agent och exempelomgång (profilen <code>mock</code>, ingen API-nyckel). Siffrorna är påhittade.
              </p>
            )}

            {product === 'europatipset' && round.spelstopp && new Date(round.spelstopp) < new Date() && (
              <p className="mq-help" role="status">
                Nästa helgomgång är inte öppnad hos Svenska Spel än. Den brukar komma efter midveckoomgången
                {round.openMidweekSpelstopp ? ` (spelstopp ${formatSpelstopp(round.openMidweekSpelstopp).toLowerCase()})` : ''}.
                Sidan byter till den när den har synkats.
              </p>
            )}

            <section className="ag-stats mq-panel" aria-label="Omgången">
              <Stat label="Omgång">{round.drawNumber}</Stat>
              <Stat label="Spelstopp" sub={formatDayTime(round.spelstopp)}>{formatSpelstopp(round.spelstopp)}</Stat>
              <Stat label="Kupong" sub={system ? `${system.rows} kr av ${system.budgetSek}` : undefined}>
                {system ? `${system.rows} rader` : '—'}
              </Stat>
              <Stat label="Chans till 13 rätt" sub={p13.percent}>{p13.odds || '—'}</Stat>
              <Stat label="Beräknad utdelning vid 13">{system && !legacy ? payoutRange(system.minPayout, system.maxPayout) : '—'}</Stat>
              <Stat label="Agenten" sub={run ? `${runKindLabel(run.kind, product)} · streck ${formatDayTime(round.streckCapturedAt)}` : undefined}>
                <span className={`ag-status is-${status.tone}`}>{status.label}</span>
                {run && <Link className="ag-log-link" to={`${text.base}/korlogg/${run.id}`}>Körlogg</Link>}
              </Stat>
            </section>

            {run?.error && run.status !== 'RUNNING' && (
              <p className="ag-error" role="alert">{runKindLabel(run.kind, product)} misslyckades: {run.error}</p>
            )}

            {system?.result && (
              <section className="ag-result mq-panel" aria-label="Resultat">
                <span className="ag-result-big">{system.result.correct} rätt</span>
                <span className="mq-text-14">
                  Agentens kupong: vinst {formatKr(system.result.winningsSek)} på {formatKr(system.costSek)} ·
                  rätt rad <code>{system.result.outcomeRow}</code>
                </span>
              </section>
            )}

            <ChangeAlert check={round.check} roundId={round.id} product={product} />

            <div className="ag-actions">
              <div className="ag-buttons">
                {system && !legacy && (
                  <a className="mq-btn-primary ag-btn-primary" href={agentCouponFileUrl(round.id)} download>
                    <Download size={16} aria-hidden="true" /> Ladda ner kupongfil ({system.rows} rader)
                  </a>
                )}
                <button type="button" className="ag-btn" onClick={() => start('FULL')} disabled={starting || running}>
                  <RefreshCw size={16} aria-hidden="true" className={running ? 'spin' : ''} /> {running ? 'Agenten kör…' : system ? 'Kör om analysen' : 'Kör analysen'}
                </button>
              </div>
              {notice && <span className={`mq-text-13 ${notice.ok ? 'is-positive' : 'is-negative'}`} role="status">{notice.text}</span>}
            </div>
            {!system && !running && (
              <p className="mq-empty">
                Agenten har ingen kupong för omgång {round.drawNumber} än. Den byggs automatiskt
                {fullAt ? ` ${fullAt}` : ''}, eller nu med <strong>Kör analysen</strong>. Matcherna och strecken nedan
                är veckans riktiga kupong.
              </p>
            )}
            {system?.headline && <p className="ag-headline">{system.headline}</p>}

            {system && !legacy && <CouponFrame system={system} />}

            <AgentMatchTable matches={round.matches} />

            <ValueCards system={system} />

            <RoundLesson lesson={round.lesson} />

            <PlayedUpload roundId={round.id} played={round.played} onUploaded={load} settleDay={text.settleDay} />

            <details className="ag-more">
              <summary>Fler körningar</summary>
              <div className="ag-buttons">
                <button type="button" className="ag-btn" onClick={() => start('CHECK')} disabled={starting || running || !system}>
                  Kör {text.checkShort}
                </button>
                <button type="button" className="ag-btn" onClick={() => start('SETTLE')} disabled={starting || running || !system}>
                  Rätta och skriv efteranalys
                </button>
              </div>
              {checkAt && settleAt && (
                <p className="mq-help">Körs annars automatiskt {checkAt} (kontroll) och {settleAt} (rättning).</p>
              )}
            </details>
            <StreckImport roundId={round.id} onImported={load} />
          </>
        )}
      </div>
    </div>
  );
}
