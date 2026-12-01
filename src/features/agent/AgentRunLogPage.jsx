import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { getAgentRun } from '../../services/api';
import { formatDayTime, formatDuration, formatUsd, productText, runKindLabel, runStatus } from './agentFormat';

/** Pretty-prints JSON input; leaves other text as is. */
function pretty(text) {
  if (!text) return '';
  try {
    return JSON.stringify(JSON.parse(text), null, 2);
  } catch {
    return text;
  }
}

/** Every model turn and tool call of one run, in order, with time and cost. */
export default function AgentRunLogPage({ product = 'stryktipset' }) {
  const text = productText(product);
  const { runId } = useParams();
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);

  const load = useCallback(() => {
    getAgentRun(runId).then((d) => { setData(d); setError(null); })
      .catch((e) => setError(e?.response?.data?.message || e.message));
  }, [runId]);

  useEffect(() => { load(); }, [load]);
  useEffect(() => {
    if (data?.run?.status !== 'RUNNING') return undefined;
    const t = setTimeout(load, 2000);
    return () => clearTimeout(t);
  }, [data, load]);

  const run = data?.run;
  const status = runStatus(run?.status);
  const start = run ? new Date(run.startedAt) : null;

  return (
    <div className="mq-page ag">
      <div className="mq-main">
        <section className="mq-intro">
          <div className="mq-intro-text">
            <h1 className="mq-h1">Körlogg</h1>
            <p className="mq-lead">
              {run ? `${runKindLabel(run.kind, product)} · omgång ${data.drawNumber ?? '—'} · körning ${run.id}` : 'Agentens steg i ordning.'}
            </p>
          </div>
          <Link to={data?.roundId ? `${text.base}?omgang=${data.roundId}` : text.base}>Till omgången</Link>
        </section>

        {error && <p className="mq-empty" role="alert">Kunde inte hämta körningen: {error}</p>}
        {!error && !data && <p className="mq-empty">Hämtar körloggen…</p>}

        {run && (
          <>
            <section className="ag-stats mq-panel" aria-label="Körningen">
              <div className="ag-stat"><div className="mq-text-12 mq-muted">Status</div>
                <div className="ag-stat-value"><span className={`ag-status is-${status.tone}`}>{status.label}</span></div></div>
              <div className="ag-stat"><div className="mq-text-12 mq-muted">Start</div>
                <div className="ag-stat-value">{formatDayTime(run.startedAt)}</div>
                <div className="mq-text-12 mq-muted">{run.trigger === 'SCHEDULED' ? 'schemalagd' : 'manuell'}</div></div>
              <div className="ag-stat"><div className="mq-text-12 mq-muted">Tid</div>
                <div className="ag-stat-value">{formatDuration(run.startedAt, run.finishedAt)}</div></div>
              <div className="ag-stat"><div className="mq-text-12 mq-muted">Verktygsanrop</div>
                <div className="ag-stat-value">{run.toolCalls}</div></div>
              <div className="ag-stat"><div className="mq-text-12 mq-muted">Tokens in / ut</div>
                <div className="ag-stat-value">{run.inputTokens.toLocaleString('sv-SE')} / {run.outputTokens.toLocaleString('sv-SE')}</div></div>
              <div className="ag-stat"><div className="mq-text-12 mq-muted">Kostnad</div>
                <div className="ag-stat-value">{formatUsd(run.costUsd)}</div>
                <div className="mq-text-12 mq-muted">{run.model}</div></div>
            </section>

            {run.error && <p className="ag-error" role="alert">{run.error}</p>}
            {run.finalText && <p className="ag-headline">{run.finalText}</p>}

            <ol className="ag-steps">
              {data.steps.map((s) => (
                <li key={s.seq} className={`ag-step ${s.type === 'LLM' ? 'is-llm' : 'is-tool'} ${s.error ? 'is-error' : ''}`}>
                  <div className="ag-step-head">
                    <span className="ag-step-seq">{s.seq}</span>
                    <span className="mq-strong">{s.type === 'LLM' ? 'Modellen' : s.tool}</span>
                    {s.error && <span className="is-negative mq-text-13">fel</span>}
                    <span className="ag-step-meta">
                      +{Math.max(0, Math.round((new Date(s.createdAt) - start) / 1000))} s · {s.durationMs} ms
                      {s.type === 'LLM' && ` · ${s.inputTokens.toLocaleString('sv-SE')}/${s.outputTokens.toLocaleString('sv-SE')} tokens · ${formatUsd(s.costUsd)}`}
                    </span>
                  </div>
                  {s.type === 'LLM'
                    ? <p className="ag-step-text">{s.output}</p>
                    : (
                      <details>
                        <summary className="mq-text-13">
                          <code>{s.input && s.input !== '{}' ? s.input.slice(0, 90) : '()'}</code>
                        </summary>
                        <pre className="ag-pre">{pretty(s.output)}</pre>
                      </details>
                    )}
                </li>
              ))}
            </ol>
            {run.status === 'RUNNING' && <p className="mq-help">Agenten kör – loggen uppdateras.</p>}
          </>
        )}
      </div>
    </div>
  );
}
