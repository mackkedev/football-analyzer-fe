import { Fragment, useEffect, useRef, useState } from 'react';
import { ArrowDown, ArrowUp, ArrowUpDown, Bot, Brain, Calculator, Check, ChevronDown, ChevronUp, Download, Pencil, RefreshCw, Sparkles, Trophy } from 'lucide-react';
import { getRowSelection, downloadRowFile, syncStryktipset, runAiProbabilities, reviewRows, getAgentFrame } from '../services/api';
import { productText } from '../features/agent/agentFormat';
import { excludedToString, spikesToString } from './SpikePicker';
import './RowExportPanel.css';

const SIGNS = ['1', 'X', '2'];
const kr = (n) => `${Math.round(n).toLocaleString('sv-SE')} kr`;
const pp = (v) => `${v > 0 ? '+' : ''}${Math.round(v * 100)}`;

/** "claude-sonnet-5-5" → "Claude Sonnet 5.5", "gemini-3.8-flash" → "Gemini 3.8 Flash". */
const modelName = (id) => (id || '')
  .replace(/-(\d+)-(\d+)$/, '-$1.$2') // version "5-5" → "5.5"
  .split('-')
  .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
  .join(' ');

const PAYOUT_BUCKETS = [
  { label: '< 500 000', max: 500_000 },
  { label: '0,5–1 milj', max: 1_000_000 },
  { label: '1–2 milj', max: 2_000_000 },
  { label: '2–5 milj', max: 5_000_000 },
  { label: '> 5 milj', max: Infinity },
];
const PAGE = 25;

/** The selected rows with each row's chance and estimated 13-rätt payout. */
function RowList({ rows, spikes, hasCustom, solo }) {
  // 'server' = the order the server ranked by (most likely, or best chance to be alone in solo mode)
  const [sortBy, setSortBy] = useState('server'); // 'server' | 'probability' | 'solo' | 'payout' | 'payout-asc'
  const [shown, setShown] = useState(PAGE);
  const hasAlone = rows.some((r) => r.aloneChance > 0);

  const sorted = sortBy === 'payout'
    ? [...rows].sort((a, b) => b.estimatedPayout13 - a.estimatedPayout13)
    : sortBy === 'payout-asc'
      ? [...rows].sort((a, b) => a.estimatedPayout13 - b.estimatedPayout13)
      : sortBy === 'probability' && solo
        ? [...rows].sort((a, b) => b.probability - a.probability)
        : sortBy === 'solo' && !solo
          ? [...rows].sort((a, b) => b.soloProbability - a.soloProbability)
          : rows; // server order
  // Clicking the payout header: highest first, click again for lowest first
  const togglePayoutSort = () => setSortBy(sortBy === 'payout' ? 'payout-asc' : 'payout');

  const buckets = PAYOUT_BUCKETS.map((b, i) => {
    const min = i === 0 ? 0 : PAYOUT_BUCKETS[i - 1].max;
    const inBucket = rows.filter((r) => r.estimatedPayout13 >= min && r.estimatedPayout13 < b.max);
    return { ...b, count: inBucket.length, chance: inBucket.reduce((s, r) => s + r.probability, 0) };
  }).filter((b) => b.count > 0);

  return (
    <div className="row-list">
      <div className="row-list-head">
        <h4>Raderna och deras utdelning</h4>
        <div className="row-list-sort">
          <button className={(sortBy === 'probability' || (sortBy === 'server' && !solo)) ? 'active' : ''}
                  onClick={() => setSortBy(solo ? 'probability' : 'server')}>
            Mest troliga
          </button>
          {hasAlone && (
            <button className={(sortBy === 'solo' || (sortBy === 'server' && solo)) ? 'active' : ''}
                    onClick={() => setSortBy(solo ? 'server' : 'solo')}
                    title="Störst chans att bli 13 rätt med ingen annan på samma rad">
              Störst chans ensam
            </button>
          )}
          <button className={sortBy === 'payout' ? 'active' : ''} onClick={() => setSortBy('payout')}>
            Högst utdelning
          </button>
          <button className={sortBy === 'payout-asc' ? 'active' : ''} onClick={() => setSortBy('payout-asc')}>
            Lägst utdelning
          </button>
        </div>
      </div>

      <div className="row-list-buckets">
        {buckets.map((b) => (
          <div key={b.label} title={`Chans att 13 rätt kommer på en rad i det här spannet: ${(b.chance * 100).toFixed(3)} %`}>
            <span>{b.label}</span>
            <strong>{b.count.toLocaleString('sv-SE')} rader</strong>
          </div>
        ))}
      </div>

      <div className="row-export-table-wrap">
        <table className="row-export-table row-list-table">
          <thead>
            <tr>
              <th>#</th>
              <th>Rad (match 1–13)</th>
              <th title="Chans att just den här raden blir 13 rätt">Chans{hasCustom ? ' (dina %)' : ''}</th>
              {hasCustom && <th title="Samma rad med modellens sannolikheter">Chans (modellen)</th>}
              {hasAlone && (
                <th title="Om raden blir 13 rätt: chansen att ingen annan har exakt samma rad (utifrån folkets streck och omsättningen)">
                  Ensam om rätt
                </th>
              )}
              {hasAlone && <th title="Chans att raden blir 13 rätt och att ingen annan har den">Chans ensam 13</th>}
              <th className="sortable" onClick={togglePayoutSort}
                  aria-sort={sortBy === 'payout' ? 'descending' : sortBy === 'payout-asc' ? 'ascending' : 'none'}
                  title="Uppskattad utdelning om raden får 13 rätt, utifrån folkets streck och omsättningen. Klicka för att sortera högst/lägst först.">
                Utdelning 13 rätt{' '}
                {sortBy === 'payout' ? <ArrowDown size={12} /> : sortBy === 'payout-asc' ? <ArrowUp size={12} /> : <ArrowUpDown size={12} />}
              </th>
            </tr>
          </thead>
          <tbody>
            {sorted.slice(0, shown).map((r, i) => (
              <tr key={r.row}>
                <td>{i + 1}</td>
                <td className="row-list-signs">
                  {r.row.split('').map((s, m) => (
                    <span key={m} className={`row-sign row-sign-${s === 'X' ? 'x' : s} ${spikes?.[m] === s ? 'row-sign-spike' : ''}`}>
                      {s}
                    </span>
                  ))}
                </td>
                <td>1 på {Math.round(1 / r.probability).toLocaleString('sv-SE')}</td>
                {hasCustom && <td>1 på {Math.round(1 / r.modelProbability).toLocaleString('sv-SE')}</td>}
                {hasAlone && (
                  <td title={`Förväntat antal andra med samma rad: ${r.expectedOtherWinners.toFixed(2)}`}>
                    {Math.round(r.aloneChance * 100)} %
                  </td>
                )}
                {hasAlone && <td>1 på {Math.round(1 / r.soloProbability).toLocaleString('sv-SE')}</td>}
                <td><strong>{kr(r.estimatedPayout13)}</strong></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {shown < sorted.length && (
        <button className="reasoning-toggle row-list-more" onClick={() => setShown((n) => n + 100)}>
          <ChevronDown size={13} /> Visa fler ({(sorted.length - shown).toLocaleString('sv-SE')} kvar)
        </button>
      )}
    </div>
  );
}

/**
 * Computes the most likely rows whose estimated 13-rätt payout is at least `minPayout`
 * for the current draw (optionally AI-adjusted), and downloads them as a Svenska Spel "egna rader" file.
 */
/** { eventNumber: [p1, pX, p2] } → "-;-;70,20,10;…" (13 entries), or undefined when nothing is set. */
function customToString(customProbs) {
  if (!customProbs || Object.keys(customProbs).length === 0) return undefined;
  return Array.from({ length: 13 }, (_, i) => customProbs[i + 1]?.join(',') || '-').join(';');
}

const pct = (v) => Math.round(v * 100);

/** Rounds shares to whole percent that add up to exactly 100 (largest remainder). */
function toWholePercent(values) {
  const sum = values.reduce((s, v) => s + v, 0);
  if (!(sum > 0)) return [0, 0, 0];
  const exact = values.map((v) => (v / sum) * 100);
  const out = exact.map(Math.floor);
  let left = 100 - out.reduce((s, v) => s + v, 0);
  exact.map((v, i) => [v - out[i], i]).sort((a, b) => b[0] - a[0])
    .forEach(([, i]) => { if (left > 0) { out[i]++; left--; } });
  return out;
}

/**
 * The signs in `locked` keep their value; the others share what is left of 100 % in the model's
 * proportions (equally if the model gives them nothing). Locked values over 100 % are scaled down to 100.
 */
function rebalance(values, locked, model) {
  const lockedSum = locked.reduce((s, i) => s + (Number(values[i]) || 0), 0);
  if (locked.length === 3 || lockedSum >= 100) {
    // Nothing left for the free signs: scale the locked ones to 100
    return toWholePercent([0, 1, 2].map((i) => (locked.includes(i) ? Number(values[i]) || 0 : 0)));
  }
  const free = [0, 1, 2].filter((i) => !locked.includes(i));
  const modelFree = free.reduce((s, i) => s + model[i], 0);
  const shares = [0, 1, 2].map((i) => {
    if (locked.includes(i)) return Number(values[i]) || 0;
    const w = modelFree > 0 ? model[i] / modelFree : 1 / free.length;
    return (100 - lockedSum) * w;
  });
  // Keep the locked values exact; only the free ones absorb the rounding
  const out = shares.map((v, i) => (locked.includes(i) ? v : Math.floor(v)));
  let left = 100 - out.reduce((s, v) => s + v, 0);
  free.map((i) => [shares[i] - out[i], i]).sort((a, b) => b[0] - a[0])
    .forEach(([, i]) => { if (left > 0) { out[i]++; left--; } });
  return out;
}

/** Inline editor for one match's own 1/X/2 percentages. */
function CustomProbEditor({ match, value, onApply, onReset, onClose }) {
  const [draft, setDraft] = useState(value || match.modelProbability.map(pct));
  // Signs the user has typed in, oldest first. At most two stay locked so one sign can always absorb the rest.
  const [locked, setLocked] = useState([]);
  const sum = draft.reduce((s, v) => s + (Number(v) || 0), 0);
  const valid = draft.every((v) => Number(v) >= 0) && sum > 0;

  const change = (i, raw) => {
    const nextLocked = [...locked.filter((j) => j !== i), i].slice(-2);
    const next = draft.map((v, j) => (j === i ? raw : v));
    setLocked(nextLocked);
    // While a field is being cleared/typed, don't overwrite it; rebalance the others around it
    if (raw === '') {
      setDraft(next);
      return;
    }
    // A sign can't take more than what the other locked sign leaves
    const otherLocked = nextLocked.filter((j) => j !== i).reduce((s, j) => s + (Number(draft[j]) || 0), 0);
    const max = Math.max(0, 100 - otherLocked);
    const clamped = Math.min(max, Math.max(0, Number(raw) || 0));
    const balanced = rebalance(next.map((v, j) => (j === i ? clamped : v)), nextLocked, match.modelProbability);
    setDraft(balanced.map((v, j) => (j === i && Number(raw) <= max ? raw : v)));
  };

  // Always hand over whole percent that add up to 100
  const apply = () => onApply(locked.length > 0
    ? rebalance(draft, locked, match.modelProbability)
    : toWholePercent(draft.map((v) => Number(v) || 0)));

  return (
    <div className="custom-editor">
      <div className="custom-editor-model">
        Modellen: {match.modelProbability.map(pct).join(' / ')} · Folket: {match.publicShare.map(pct).join(' / ')}
      </div>
      <div className="custom-editor-inputs">
        {SIGNS.map((s, i) => (
          <label key={s} title={locked.includes(i) ? 'Ditt värde' : 'Räknas ut automatiskt i modellens proportioner'}>
            <span>{s}</span>
            <input type="number" min="0" max="100" step="1" value={draft[i]}
                   className={locked.length > 0 && !locked.includes(i) ? 'auto' : ''}
                   onChange={(e) => change(i, e.target.value)} />
          </label>
        ))}
        <span className={`custom-editor-sum ${sum === 100 ? '' : 'off'}`}>
          Summa {sum} %{sum !== 100 && sum > 0 ? ' (skalas till 100)' : ''}
        </span>
      </div>
      <div className="custom-editor-model">
        Ändra ett tecken så fördelas resten automatiskt efter modellen. Ändrar du två tecken räknas det tredje ut.
      </div>
      <div className="custom-editor-actions">
        <button className="btn-refresh" disabled={!valid} onClick={apply}>Använd</button>
        {value && <button className="btn-history" onClick={onReset}>Återställ till modellen</button>}
        <button className="reasoning-toggle" onClick={onClose}>Stäng</button>
      </div>
    </div>
  );
}

const VERDICTS = {
  STARK: { label: 'Stark radsamling', cls: 'verdict-good' },
  OK: { label: 'OK med förbättringar', cls: 'verdict-ok' },
  SVAG: { label: 'Svag radsamling', cls: 'verdict-weak' },
};
const SEVERITY = { HIGH: 'Viktigt', MEDIUM: 'Bör ses över', LOW: 'Notering' };

/** The AI's conclusions about the shown rows, with one-click suggestions. */
function RowReview({ review, matches, onApply }) {
  const [applied, setApplied] = useState({});
  const verdict = VERDICTS[review.verdict] || VERDICTS.OK;
  const teams = (n) => {
    const m = matches.find((x) => x.eventNumber === n);
    return m ? `${m.homeTeam} – ${m.awayTeam}` : '';
  };

  return (
    <div className="row-review">
      <div className="row-review-head">
        <h4><Sparkles size={15} /> AI-granskning</h4>
        <span className={`row-review-verdict ${verdict.cls}`}>{verdict.label}</span>
      </div>
      {review.summary && <p className="row-review-summary">{review.summary}</p>}

      <ul className="row-review-findings">
        {review.findings.map((f, i) => (
          <li key={i} className={`row-review-finding sev-${(f.severity || 'MEDIUM').toLowerCase()}`}>
            <div className="row-review-finding-head">
              <span className="row-review-sev">{SEVERITY[f.severity] || SEVERITY.MEDIUM}</span>
              {f.eventNumber != null && (
                <span className="row-review-match">Match {f.eventNumber} · {teams(f.eventNumber)}</span>
              )}
            </div>
            <strong>{f.title}</strong>
            {f.detail && <p>{f.detail}</p>}
            {f.suggestion && f.suggestion.type !== 'NONE' && (
              <button
                className={applied[i] ? 'btn-history' : 'btn-refresh'}
                disabled={applied[i]}
                onClick={() => { onApply(f.suggestion); setApplied((a) => ({ ...a, [i]: true })); }}
              >
                {applied[i] ? <><Check size={13} /> Tillagt — räkna om</> : f.suggestion.label}
              </button>
            )}
          </li>
        ))}
      </ul>
      <p className="row-review-note">
        AI:n ändrar inte raderna. Förslag du klickar i läggs in som spikar, egna procent eller inställningar —
        klicka sedan Räkna för att se effekten.
      </p>
    </div>
  );
}

export default function RowExportPanel({ product, spikes = {}, customProbs = {}, onCustomProbsChange, onSpikesChange,
  excluded = {}, onExcludedChange, onSynced }) {
  const [review, setReview] = useState(null);
  const [editMatch, setEditMatch] = useState(null);
  const [lastInputs, setLastInputs] = useState(null); // spikes + own % the shown result was calculated with
  const [rows, setRows] = useState(1280);
  const [minPayout, setMinPayout] = useState(400000);
  const [aiWeightPct, setAiWeightPct] = useState(25);
  const [variationPct, setVariationPct] = useState(25);
  const [mode, setMode] = useState('likely'); // 'likely' | 'solo' | 'value'
  // The agent's coupon (Stryktipset/Europatipset), when it was loaded as the inputs (spikes, own %, red marks, rows, floor, mode)
  const [agentFrame, setAgentFrame] = useState(null);
  const [calcWhenReady, setCalcWhenReady] = useState(false);
  // Downloading the file also registers the rows as the coupon you submitted (products with an agent)
  const hasAgent = product === 'stryktipset' || product === 'europatipset';
  const agentText = productText(product);
  const [registerPlayed, setRegisterPlayed] = useState(hasAgent);
  const [notice, setNotice] = useState(null);
  const [minAlonePct, setMinAlonePct] = useState(0);
  const [result, setResult] = useState(null);
  const [busy, setBusy] = useState(null); // 'sync' | 'ai' | 'calc' | 'download'
  const [error, setError] = useState(null);
  const [aiInfo, setAiInfo] = useState(null);
  const [openMatch, setOpenMatch] = useState(null);
  const [showSources, setShowSources] = useState(false);

  const aiWeight = Math.min(100, Math.max(0, aiWeightPct)) / 100;
  const variation = Math.min(100, Math.max(0, variationPct)) / 100;
  const minAloneChance = Math.min(99, Math.max(0, minAlonePct)) / 100;

  const run = async (kind, fn) => {
    setBusy(kind);
    setError(null);
    try {
      await fn();
    } catch (err) {
      setError(err.response?.data?.message || err.message);
    } finally {
      setBusy(null);
    }
  };

  // Spikes as 13 characters for the API, e.g. "1--X---2-----" ('-' = free match)
  const spikeString = spikesToString(spikes);
  const customString = customToString(customProbs);
  const excludedString = excludedToString(excluded);
  const excludedCount = Object.values(excluded).reduce((s, e) => s + e.length, 0);
  const inputsKey = `${spikeString || ''}|${customString || ''}|${excludedString || ''}`;
  const inputsChanged = result && lastInputs !== inputsKey;
  const customCount = Object.keys(customProbs).length;

  // New random seed on every calculation when variation > 0 (server picks it and returns it)
  const fetchRows = async () => {
    const res = await getRowSelection(product, rows, minPayout, aiWeight, variation, undefined, spikeString, customString,
      mode, minAloneChance || undefined, excludedString);
    // Tolerate an older backend without own-% support: fall back to the probabilities it used
    res.matches = (res.matches || []).map((m) => ({ ...m, modelProbability: m.modelProbability ?? m.probability }));
    res.rows = (res.rows || []).map((r) => ({ ...r, modelProbability: r.modelProbability ?? r.probability }));
    res.aiWeightRequested = aiWeight; // so download and review reproduce exactly these rows
    setResult(res);
    setLastInputs(inputsKey);
    setReview(null); // a review belongs to the rows it was made for
  };

  // Same settings and seed as the shown result, so the AI reviews (and the file contains) exactly these rows
  const shownArgs = () => [
    product, result.rowsRequested, result.minPayout13, result.aiWeightRequested ?? aiWeight, result.variationUsed,
    result.seed ?? undefined, result.spikeCount > 0 ? result.spikes : undefined, result.customProbabilities ?? undefined,
    result.mode ?? undefined, result.minAloneChance || undefined, result.excluded ?? undefined,
  ];

  const runReview = () => run('review', async () => {
    setReview(null);
    setReview(await reviewRows(...shownArgs()));
  });

  // Apply one of the AI's suggestions to the inputs; the user then recalculates
  const applySuggestion = (s) => {
    switch (s.type) {
      case 'SET_PROBABILITIES':
        onCustomProbsChange?.({ ...customProbs, [s.eventNumber]: toWholePercent(s.probabilities.map(Number)) });
        break;
      case 'ADD_SPIKE':
        onSpikesChange?.({ ...spikes, [s.eventNumber]: s.sign });
        break;
      case 'REMOVE_SPIKE': {
        const next = { ...spikes };
        delete next[s.eventNumber];
        onSpikesChange?.(next);
        break;
      }
      case 'SET_MIN_PAYOUT':
        setMinPayout(s.value);
        break;
      case 'SET_ROWS':
        setRows(s.value);
        break;
      default:
    }
  };

  const applyCustom = (eventNumber, values) => {
    onCustomProbsChange?.({ ...customProbs, [eventNumber]: values });
    setEditMatch(null);
  };
  const resetCustom = (eventNumber) => {
    const next = { ...customProbs };
    delete next[eventNumber];
    onCustomProbsChange?.(next);
    setEditMatch(null);
  };

  const calculate = () => run('calc', fetchRows);

  // Recalculate automatically when spikes or own % change after a result is shown (e.g. after "Använd"),
  // so the 1/X/2 row counts follow. Each input combination is tried once, so a failing call doesn't loop.
  const autoTried = useRef(null);
  useEffect(() => {
    if (!result || busy || lastInputs === inputsKey || autoTried.current === inputsKey) return undefined;
    const t = setTimeout(() => {
      autoTried.current = inputsKey;
      calculate();
    }, 300);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [inputsKey, busy, result, lastInputs]);
  const syncAndCalculate = () => run('sync', async () => {
    await syncStryktipset(product);
    onSynced?.();
    await fetchRows();
  });
  const analyse = () => run('ai', async () => {
    const info = await runAiProbabilities(product);
    setAiInfo(info);
    await fetchRows();
  });
  // Download exactly the rows that are shown: reuse the settings and seed of the last calculation
  const download = () => run('download', async () => {
    setNotice(null);
    await downloadRowFile(...shownArgs(), registerPlayed);
    if (registerPlayed) {
      setNotice(`Registrerad som er inlämnade kupong för omgång ${result.drawNumber} (${result.rowsReturned} rader). `
        + `Den rättas på ${agentText.settleDay} bredvid agentens kupong.`);
    }
  });

  // Load the agent's coupon as the inputs; the rows are calculated once the parent has the new spikes and own %
  const useAgentCoupon = () => run('agent', async () => {
    setNotice(null);
    let frame;
    try {
      frame = await getAgentFrame(product);
    } catch (err) {
      if (err.response?.status === 404) throw new Error('Agenten har ingen kupong för den här omgången än.');
      throw err;
    }
    onSpikesChange(frame.spikes || {});           // first: it may clean old red marks…
    onCustomProbsChange(frame.probabilities || {});
    onExcludedChange(frame.excluded || {});       // …that the agent's own red marks then replace
    setRows(frame.rows);
    setMinPayout(frame.payoutFloor);
    setMode(frame.mode);
    setVariationPct(0);
    setMinAlonePct(0);
    setAgentFrame(frame);
    setCalcWhenReady(true);
  });
  useEffect(() => {
    if (!calcWhenReady) return;
    setCalcWhenReady(false);
    run('calc', fetchRows);
    // fetchRows reads the props and settings of this render, which hold the agent's frame
  }, [calcWhenReady]); // eslint-disable-line react-hooks/exhaustive-deps

  const draws = result && result.probabilityOf13 > 0 ? Math.round(1 / result.probabilityOf13) : null;
  const hasAi = result?.matches?.some((m) => m.aiProbability);

  return (
    <section className="row-export card">
      <details className="model-explainer" open>
        <summary>Så fungerar modellen</summary>
        <ol>
          <li>
            <strong>Hur troligt är varje tecken?</strong> Det räknas från oddsen och kan justeras av AI-analysen.
            Sätter du <em>Din %</em> på en match används dina siffror i stället.
          </li>
          <li>
            <strong>Vad betalar en rad?</strong> Det bestäms bara av hur folket har spelat (strecken). Tecken som få
            har spelat ger mer pengar. Din % påverkar inte utdelningen.
          </li>
          <li>
            <strong>Vilka rader väljs?</strong> Bara rader som beräknas betala minst din lägsta utdelning vid 13 rätt
            är med. Av dem tas de troligaste.
          </li>
        </ol>
        <p>
          <strong>Exempel:</strong> folket spelar 1:an till 59 % och 2:an till 15 %, och du ger 2:an 35 %. Då betalar
          2:an bra <em>och</em> du tror på den, så den hamnar i nästan alla rader. 1:an betalar för dåligt och kommer
          sällan över gränsen.
        </p>
        <p>
          <strong>Din % är alltså hur troligt du tror att tecknet är, inte hur stor del av raderna som ska få det.</strong>{' '}
          Höjer du ett tecken kommer det med oftare, och sänker du det kommer det med mer sällan. Men 35 % blir inte
          35 % av raderna. Kolumnerna <em>1/X/2 rader</em> visar hur det faktiskt blev.
        </p>
        <p>
          <strong>Ensam med 13:</strong> om en rad blir 13 rätt delar du potten med alla som har samma rad. Utifrån
          folkets streck och omsättningen räknas hur många andra som väntas ha raden, och därmed chansen att du är
          ensam. Läget <em>Ensam med 13</em> väljer de rader där chans till 13 rätt × chans att vara ensam är störst.
          Med <em>Minsta chans ensam</em> tar du bara med rader som du med stor sannolikhet är ensam på om de går in.
        </p>
        <p className="model-explainer-more">
          <strong>Spikar</strong> låser ett tecken i alla rader. <strong>Rödmarkerade</strong> tecken finns inte i någon
          rad — de rader som blir över väljs som vanligt. <strong>Variation</strong> lottar en ny utdelningsgräns
          och nya rader vid varje beräkning; sätt den till 0 för att få samma rader varje gång.
        </p>
      </details>
      <div className="row-export-head">
        <h3 className="row-export-title"><Calculator size={16} /> Rader med hög utdelning</h3>
        <p className="row-export-sub">
          De mest sannolika raderna bland dem som beräknas ge minst vald utdelning vid 13 rätt.
          Sannolikheterna bygger på oddsen och kan justeras av AI:ns analys (med webbsökning).
        </p>
      </div>

      <div className="row-export-form">
        <label>
          <span>Antal rader (kr)</span>
          <input type="number" min="1" max="10000" value={rows}
                 onChange={(e) => setRows(Number(e.target.value))} />
        </label>
        <label>
          <span>Minsta utdelning 13 rätt</span>
          <input type="number" min="0" step="50000" value={minPayout}
                 onChange={(e) => setMinPayout(Number(e.target.value))} />
        </label>
        <label>
          <span>AI-vikt (%)</span>
          <input type="number" min="0" max="100" step="5" value={aiWeightPct}
                 onChange={(e) => setAiWeightPct(Number(e.target.value))} />
        </label>
        <label title="0 = alltid samma rader. Högre värde = varje beräkning lottar en egen lägsta utdelning över din gräns (25 % → upp till 2,25×, 50 % → 3,5×, 100 % → 6×, oftast i övre delen) och slumpar raderna viktat efter sannolikhet.">
          <span>Variation (%)</span>
          <input type="number" min="0" max="100" step="5" value={variationPct}
                 onChange={(e) => setVariationPct(Number(e.target.value))} />
        </label>
        <label title="Mest troliga = högst chans till 13 rätt. Ensam med 13 = högst chans att få 13 rätt med ingen annan på samma rad.">
          <span>Välj rader efter</span>
          <select value={mode} onChange={(e) => setMode(e.target.value)}>
            <option value="likely">Mest troliga</option>
            <option value="solo">Ensam med 13</option>
            <option value="value">Värde (chans × utdelning)</option>
          </select>
        </label>
        <label title="Ta bara med rader där du med minst denna chans är ensam om raden går in. 0 = ingen gräns.">
          <span>Minsta chans ensam (%)</span>
          <input type="number" min="0" max="99" step="5" value={minAlonePct}
                 onChange={(e) => setMinAlonePct(Number(e.target.value))} />
        </label>
        <div className="row-export-actions">
          {hasAgent && (
            <button className="btn-refresh" onClick={useAgentCoupon} disabled={!!busy}
                    title="Läs in agentens kupong: dess sannolikheter, spikar, rödmarkerade tecken, antal rader, golv och läge">
              <Bot size={14} className={busy === 'agent' ? 'spin' : ''} />
              Använd agentens kupong
            </button>
          )}
          <button className="btn-refresh" onClick={syncAndCalculate} disabled={!!busy}
                  title="Hämta senaste odds, streck och omsättning från Svenska Spel och räkna om">
            <RefreshCw size={14} className={busy === 'sync' ? 'spin' : ''} />
            Uppdatera &amp; räkna
          </button>
          <button className="btn-refresh" onClick={analyse} disabled={!!busy}
                  title="Låt AI:n söka nyheter, skador och form för alla 13 matcher (tar upp till en minut)">
            <Brain size={14} className={busy === 'ai' ? 'spin' : ''} />
            {busy === 'ai' ? 'AI analyserar…' : 'AI-analys'}
          </button>
          <button className="btn-refresh" onClick={calculate} disabled={!!busy}>
            <Calculator size={14} className={busy === 'calc' ? 'spin' : ''} />
            Räkna
          </button>
          <button className="btn-history" onClick={download} disabled={!!busy || !result || result.rowsReturned === 0}>
            <Download size={14} />
            Ladda ner fil
          </button>
          {hasAgent && (
            <label className="row-export-check" title={`Raderna sparas som er inlämnade kupong och rättas på ${agentText.settleDay} bredvid agentens`}>
              <input type="checkbox" checked={registerPlayed} onChange={(e) => setRegisterPlayed(e.target.checked)} />
              <span>Registrera som vår inlämnade kupong</span>
            </label>
          )}
          <button className="btn-refresh" onClick={runReview}
                  disabled={!!busy || !result || result.rowsReturned === 0 || inputsChanged}
                  title={inputsChanged
                    ? 'Räkna om först — granskningen gäller raderna som visas'
                    : 'Låt AI:n granska raderna och föreslå ändringar (tar upp till en minut)'}>
            <Sparkles size={14} className={busy === 'review' ? 'spin' : ''} />
            {busy === 'review' ? 'AI granskar…' : 'AI-granska raderna'}
          </button>
        </div>
      </div>

      {Object.keys(spikes).length > 0 && (
        <div className="row-export-sub">
          Spikar från ovan används: {Object.entries(spikes)
            .sort(([a], [b]) => a - b).map(([n, s]) => `${n}:${s}`).join(', ')}
        </div>
      )}
      {excludedCount > 0 && (
        <div className="row-export-sub">
          Rödmarkerade tecken tas inte med: {Object.entries(excluded)
            .sort(([a], [b]) => a - b).map(([n, e]) => `${n}: ej ${e.join('/')}`).join(', ')}
          {' '}<button className="reasoning-toggle" onClick={() => onExcludedChange?.({})}>Rensa alla</button>
        </div>
      )}
      {customCount > 0 && (
        <div className="row-export-sub">
          Egna procent i {customCount} match{customCount === 1 ? '' : 'er'}: {Object.entries(customProbs)
            .sort(([a], [b]) => a - b).map(([n, p]) => `${n}: ${p.join('/')}`).join(', ')}
          {' '}<button className="reasoning-toggle" onClick={() => onCustomProbsChange?.({})}>Rensa alla</button>
        </div>
      )}
      {inputsChanged && (
        <div className="row-export-info">Spikar, rödmarkeringar eller egna procent har ändrats — räknar om…</div>
      )}

      {agentFrame && (
        <div className="row-export-info">
          Agentens kupong är inläst ({agentFrame.kind === 'CHECK' ? agentText.checkShort : agentText.fullShort},
          {' '}omgång {agentFrame.drawNumber}{agentFrame.simulated ? ', simulerad agent' : ''}):
          {' '}{agentFrame.rows} rader, golv {kr(agentFrame.payoutFloor)}, läge {agentFrame.mode === 'solo' ? 'Ensam med 13' : 'Värde'}.
          {agentFrame.reason && <> {agentFrame.reason}</>}
          <div className="row-export-warn-note">
            Agenten räknade på strecken från {new Date(agentFrame.streckCapturedAt).toLocaleString('sv-SE', { dateStyle: 'short', timeStyle: 'short' })}.
            Här används de senast synkade strecken, så raderna blir identiska så länge strecken inte har ändrats.
            Ändrar du något räknas raderna om utifrån dina val.
          </div>
        </div>
      )}
      {notice && <div className="row-export-info">{notice}</div>}
      {error && <div className="row-export-error">{error}</div>}
      {aiInfo && (
        <div className={`row-export-info ${aiInfo.matchesChanged === 0 ? 'row-export-warn' : ''}`}>
          AI-analys klar
          {aiInfo.model && <> ({modelName(aiInfo.model)}
            {aiInfo.searches != null && `, ${aiInfo.searches} sökningar`}, {aiInfo.sources} källor)</>}
          : ändrade <strong>{aiInfo.matchesChanged} av {aiInfo.matchesUpdated}</strong> matcher jämfört med oddsen
          {aiInfo.valuePicks > 0 && `, spelvärde i ${aiInfo.valuePicks} matcher`}
          {aiInfo.matchesMissing?.length > 0 && ` · saknas: ${aiInfo.matchesMissing.join(', ')}`}
          {aiInfo.matchesChanged === 0 && (
            <div className="row-export-warn-note">
              AI:n hittade inget som flyttar oddsen{aiInfo.searches === 0 ? ' och gjorde inga sökningar' : ''} —
              raderna blir desamma som utan AI.
            </div>
          )}
        </div>
      )}

      {result && (
        <>
          <div className="row-export-stats">
            <div><span>Rader</span><strong>{result.rowsReturned} / {result.rowsRequested}</strong></div>
            {result.spikeCount > 0 && (
              <div title="Sannolikheten att alla spikar sitter — taket för chansen till 13 rätt">
                <span>Spikar sitter</span><strong>{result.spikeCount} st · {(result.spikesProbability * 100).toFixed(1)} %</strong></div>
            )}
            {result.excludedCount > 0 && (
              <div title="Sannolikheten att inget av de rödmarkerade tecknen går in — också ett tak för chansen till 13 rätt">
                <span>Rödmarkerade går ej in</span>
                <strong>{result.excludedCount} st · {(result.excludedProbability * 100).toFixed(1)} %</strong></div>
            )}
            <div><span>Chans till 13 rätt{result.customCount > 0 ? ' (dina %)' : ''}</span>
              <strong>{(result.probabilityOf13 * 100).toFixed(3)} %{draws ? ` (≈ 1 på ${draws.toLocaleString('sv-SE')})` : ''}</strong></div>
            {result.customCount > 0 && result.modelProbabilityOf13 > 0 && (
              <div title="Samma rader, men med modellens sannolikheter (odds + AI) i stället för dina egna procent">
                <span>Chans enligt modellen</span>
                <strong>{(result.modelProbabilityOf13 * 100).toFixed(3)} % (≈ 1 på {Math.round(1 / result.modelProbabilityOf13).toLocaleString('sv-SE')})</strong>
              </div>
            )}
            {result.soloProbabilityOf13 > 0 && (
              <div title="Chans att någon av raderna blir 13 rätt och att ingen annan har samma rad">
                <span>Chans ensam med 13 rätt</span>
                <strong>{(result.soloProbabilityOf13 * 100).toFixed(3)} % (≈ 1 på {Math.round(1 / result.soloProbabilityOf13).toLocaleString('sv-SE')})</strong>
              </div>
            )}
            {result.averageAloneChance > 0 && (
              <div title="Om 13 rätt kommer på någon av raderna: hur ofta du då är ensam vinnare">
                <span>Ensam om 13 rätt kommer</span>
                <strong>{Math.round(result.averageAloneChance * 100)} %</strong>
              </div>
            )}
            <div><span>Beräknad utdelning</span>
              <strong>{kr(result.lowestEstimatedPayout13)} – {kr(result.highestEstimatedPayout13)}</strong></div>
            {result.variationUsed > 0 && (
              <div title="Lottad lägsta utdelning för just den här beräkningen. Klicka Räkna igen för ett nytt spann.">
                <span>Lägsta nivå (lottad)</span><strong>{kr(result.effectiveMinPayout13)}</strong></div>
            )}
            {result.probabilityOf13 > 0 && (
              <div title="Utdelningen du kan vänta dig om du får 13 rätt — snitt av radernas utdelning viktat efter hur troliga de är">
                <span>Trolig utdelning vid 13 rätt</span>
                <strong>{kr(result.rows.reduce((s, r) => s + r.probability * r.estimatedPayout13, 0) / result.probabilityOf13)}</strong>
              </div>
            )}
            <div title="Summan av chans × utdelning för alla rader: vad 13-rättsvinsten är värd i snitt per omgång. Jämför med insatsen. Bara 13 rätt räknas — 10–12 rätt tillkommer.">
              <span>Förväntad 13-rättsvinst / insats</span>
              <strong>{kr(result.rows.reduce((s, r) => s + r.probability * r.estimatedPayout13, 0))} / {kr(result.rowsReturned)}</strong>
            </div>
            <div><span>Omsättning</span>
              <strong title={result.netSaleSource}>{kr(result.netSaleUsed)}</strong></div>
            <div><span>AI-vikt använd</span>
              <strong>{Math.round(result.aiWeightUsed * 100)} %{result.aiUpdatedAt ? ` · ${new Date(result.aiUpdatedAt).toLocaleString('sv-SE', { dateStyle: 'short', timeStyle: 'short' })}` : ''}</strong></div>
          </div>

          {result.aiBigWinPlan && (
            <div className="big-win-plan">
              <div className="big-win-plan-head">
                <Trophy size={15} /> AI:ns plan för storvinst
                {result.aiModel && (
                  <span className="big-win-plan-meta">
                    {modelName(result.aiModel)}{result.aiSearches != null ? ` · ${result.aiSearches} sökningar` : ''}
                  </span>
                )}
              </div>
              <p>{result.aiBigWinPlan}</p>
              <p className="big-win-plan-hint">
                Tecknen AI:n anser värda att spela syns i kolumnen <em>Spelvärde</em>. De ändrar inte raderna av sig
                själva — lägg dem som spikar eller egna procent om du håller med.
              </p>
            </div>
          )}

          <div className="row-export-table-wrap">
            <table className="row-export-table">
              <thead>
                <tr>
                  <th>#</th><th>Match</th>
                  <th title="Sannolikhet 1 / X / 2 som beräkningen använder. Klicka för att sätta egna procent.">Din % (1/X/2)</th>
                  {SIGNS.map((s) => <th key={s} title="Sannolikhet / Svenska folket. Över 1 = understreckad">{s} värde</th>)}
                  {hasAi && <th title="AI:ns sannolikhet minus oddsens, i procentenheter (1 / X / 2)">AI vs odds</th>}
                  {hasAi && <th title="Tecken AI:n anser värda att spela för en stor vinst: verklig chans klart över folkets streck">Spelvärde</th>}
                  {SIGNS.map((s) => <th key={`n${s}`} title="Antal valda rader med tecknet">{s} rader</th>)}
                  {hasAi && <th />}
                </tr>
              </thead>
              <tbody>
                {result.matches.map((m) => {
                  const open = openMatch === m.eventNumber;
                  const editing = editMatch === m.eventNumber;
                  const own = customProbs[m.eventNumber];
                  const shown = own || m.modelProbability.map(pct);
                  return (
                    <Fragment key={m.eventNumber}>
                      <tr>
                        <td>{m.eventNumber}</td>
                        <td className="row-export-match">{m.homeTeam} – {m.awayTeam}</td>
                        <td>
                          <button
                            className={`custom-prob-btn ${own ? 'custom-set' : ''}`}
                            onClick={() => setEditMatch(editing ? null : m.eventNumber)}
                            title={own
                              ? `Egna procent. Modellen: ${m.modelProbability.map(pct).join(' / ')}`
                              : 'Modellens procent — klicka för att ändra'}
                          >
                            {shown.join(' / ')} <Pencil size={11} />
                          </button>
                        </td>
                        {m.valueRatio.map((v, i) => (
                          <td key={i} className={v >= 1.15 ? 'val-under' : v <= 0.85 ? 'val-over' : ''}
                              title={`Sannolikhet ${(m.probability[i] * 100).toFixed(0)} % · Streck ${(m.publicShare[i] * 100).toFixed(0)} %`}>
                            {v.toFixed(2)}
                          </td>
                        ))}
                        {hasAi && (
                          <td className="row-export-ai">
                            {m.aiProbability
                              ? m.aiProbability.map((a, i) => pp(a - m.oddsProbability[i])).join(' / ')
                              : '—'}
                          </td>
                        )}
                        {hasAi && (
                          <td className="value-signs" title={m.aiValueNote || ''}>
                            {m.aiValueSigns?.length > 0
                              ? m.aiValueSigns.map((s) => (
                                <span key={s} className={`row-sign row-sign-${s === 'X' ? 'x' : s}`}>{s}</span>
                              ))
                              : <span className="value-none">—</span>}
                          </td>
                        )}
                        {m.timesInSelection.map((n, i) => <td key={`n${i}`}>{n}</td>)}
                        {hasAi && (
                          <td>
                            {(m.aiReasoning || m.aiValueNote) && (
                              <button className="reasoning-toggle" onClick={() => setOpenMatch(open ? null : m.eventNumber)}>
                                {open ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
                              </button>
                            )}
                          </td>
                        )}
                      </tr>
                      {editing && (
                        <tr className="row-export-detail">
                          <td />
                          <td colSpan={12}>
                            <CustomProbEditor
                              match={m}
                              value={own}
                              onApply={(values) => applyCustom(m.eventNumber, values)}
                              onReset={() => resetCustom(m.eventNumber)}
                              onClose={() => setEditMatch(null)}
                            />
                          </td>
                        </tr>
                      )}
                      {open && (
                        <tr className="row-export-detail">
                          <td />
                          <td colSpan={12}>
                            {m.aiReasoning && <p>{m.aiReasoning}</p>}
                            {m.aiFactors?.length > 0 && (
                              <ul>{m.aiFactors.map((f) => <li key={f}>{f}</li>)}</ul>
                            )}
                            {m.aiValueNote && (
                              <p className="value-note">
                                <strong>Spelvärde{m.aiValueSigns?.length > 0 ? ` (${m.aiValueSigns.join(', ')})` : ''}:</strong>{' '}
                                {m.aiValueNote}
                              </p>
                            )}
                          </td>
                        </tr>
                      )}
                    </Fragment>
                  );
                })}
              </tbody>
            </table>
          </div>

          {review && (
            <RowReview review={review} matches={result.matches} onApply={applySuggestion} />
          )}

          {result.rows?.length > 0 && (
            <RowList key={result.mode} rows={result.rows} spikes={result.spikes} hasCustom={result.customCount > 0}
                     solo={result.mode === 'solo'} />
          )}

          {result.aiSources?.length > 0 && (
            <div className="row-export-sources">
              <button className="reasoning-toggle" onClick={() => setShowSources((v) => !v)}>
                {showSources ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
                {result.aiSources.length} källor som AI:n använde
              </button>
              {showSources && (
                <ul>
                  {result.aiSources.map((s) => {
                    const [title, url] = s.split(' — ');
                    return <li key={s}>{url ? <a href={url} target="_blank" rel="noreferrer">{title}</a> : s}</li>;
                  })}
                </ul>
              )}
            </div>
          )}

          <ul className="row-export-notes">
            {result.notes.map((n) => <li key={n}>{n}</li>)}
          </ul>
        </>
      )}
    </section>
  );
}
