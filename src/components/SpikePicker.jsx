import { useState } from 'react';
import { Sparkles } from 'lucide-react';
import { syncStryktipsetCoupon } from '../services/api';
import './SpikePicker.css';

const SIGNS = ['1', 'X', '2'];
/** The 128 kr AI coupon has 6 singles — spikes are singles, so at most 6. */
export const MAX_COUPON_SPIKES = 6;

/** { eventNumber: sign } → "1--X---2-----" ('-' = free), or undefined when nothing is spiked. */
export function spikesToString(spikes) {
  if (!spikes || Object.keys(spikes).length === 0) return undefined;
  return Array.from({ length: 13 }, (_, i) => spikes[i + 1] || '-').join('');
}

/** { eventNumber: ['2'] } → "-;2;-;…" (13 entries), or undefined when nothing is rödmarkerat. */
export function excludedToString(excluded) {
  if (!excluded || Object.keys(excluded).length === 0) return undefined;
  return Array.from({ length: 13 }, (_, i) => excluded[i + 1]?.join('') || '-').join(';');
}

/**
 * Lets the user lock (spika) a sign per match, or rödmarkera signs they don't believe in. Spikes are used by the
 * AI coupon (generated from here) and by the row calculation in RowExportPanel; red marks only by the calculation.
 */
export default function SpikePicker({ product, events = [], spikes, onChange, excluded = {}, onExcludedChange,
  onCouponGenerated }) {
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState(null);
  const [error, setError] = useState(null);
  const [clickMode, setClickMode] = useState('spike'); // 'spike' | 'exclude'

  const count = Object.keys(spikes).length;
  const excludedCount = Object.values(excluded).reduce((s, e) => s + e.length, 0);
  const tooMany = count > MAX_COUPON_SPIKES;

  const toggleSpike = (eventNumber, sign) => {
    const next = { ...spikes };
    if (next[eventNumber] === sign) delete next[eventNumber];
    else next[eventNumber] = sign;
    onChange(next); // the page drops a red mark on a sign that gets spiked
  };

  const toggleExcluded = (eventNumber, sign) => {
    const current = excluded[eventNumber] || [];
    const next = { ...excluded };
    if (current.includes(sign)) {
      const left = current.filter((s) => s !== sign);
      if (left.length > 0) next[eventNumber] = left;
      else delete next[eventNumber];
    } else {
      if (current.length >= 2) {
        setError(`Match ${eventNumber}: minst ett tecken måste vara kvar — ta bort en rödmarkering först.`);
        return;
      }
      next[eventNumber] = [...current, sign].sort((a, b) => SIGNS.indexOf(a) - SIGNS.indexOf(b));
      // Red-marking the spiked sign removes the spike
      if (spikes[eventNumber] === sign) {
        const nextSpikes = { ...spikes };
        delete nextSpikes[eventNumber];
        onChange(nextSpikes);
      }
    }
    setError(null);
    onExcludedChange?.(next);
  };

  const toggle = (eventNumber, sign) => (clickMode === 'exclude'
    ? toggleExcluded(eventNumber, sign)
    : toggleSpike(eventNumber, sign));

  const generateCoupon = async () => {
    setBusy(true);
    setError(null);
    setMessage(null);
    try {
      await syncStryktipsetCoupon(product, spikesToString(spikes));
      setMessage(count > 0
        ? `AI-kupongen är genererad med ${count} spik${count === 1 ? '' : 'ar'}.`
        : 'AI-kupongen är genererad.');
      onCouponGenerated?.();
    } catch (err) {
      setError(err.response?.data?.message || err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="spike-picker card">
      <div className="spike-picker-head">
        <div>
          <h3 className="spike-picker-title">
            Spikar{count > 0 ? ` (${count})` : ''}
            {excludedCount > 0 && <span className="spike-picker-excluded-count"> · {excludedCount} rödmarkerade</span>}
          </h3>
          <p className="spike-picker-sub">
            <strong>Spika</strong>: klicka ett tecken för att låsa det, klicka igen för att ta bort. Spikarna gäller både
            AI-kupongen (128 kr, max {MAX_COUPON_SPIKES} spikar) och radberäkningen nedan.{' '}
            <strong>Rödmarkera</strong>: tecken du inte tror går in — radberäkningen tar inte med dem i någon rad
            (högst två per match).
          </p>
          <div className="spike-mode" role="group" aria-label="Vad ett klick gör">
            <button type="button" className={clickMode === 'spike' ? 'active' : ''}
                    onClick={() => setClickMode('spike')}>Spika</button>
            <button type="button" className={`spike-mode-exclude ${clickMode === 'exclude' ? 'active' : ''}`}
                    onClick={() => setClickMode('exclude')}>Rödmarkera</button>
          </div>
        </div>
        <div className="spike-picker-actions">
          {count > 0 && (
            <button className="btn-history" onClick={() => onChange({})} disabled={busy}>Rensa spikar</button>
          )}
          {excludedCount > 0 && (
            <button className="btn-history" onClick={() => onExcludedChange?.({})} disabled={busy}>
              Rensa rödmarkeringar
            </button>
          )}
          <button
            className="btn-refresh"
            onClick={generateCoupon}
            disabled={busy || tooMany}
            title={tooMany
              ? `AI-kupongen har bara ${MAX_COUPON_SPIKES} singlar — ta bort ${count - MAX_COUPON_SPIKES} spik(ar)`
              : 'Låt AI:n bygga 128 kr-kupongen runt dina spikar (tar upp till en minut)'}
          >
            <Sparkles size={14} className={busy ? 'spin' : ''} />
            {busy ? 'AI bygger kupong…' : count > 0 ? 'AI-kupong med spikar' : 'AI-kupong'}
          </button>
        </div>
      </div>

      <div className="spike-picker-grid">
        {[...events].sort((a, b) => a.eventNumber - b.eventNumber).map((e) => (
          <div key={e.eventNumber} className={`spike-match ${spikes[e.eventNumber] ? 'spike-set' : ''}`}>
            <span className="spike-num">{e.eventNumber}</span>
            <span className="spike-teams" title={`${e.homeTeam} – ${e.awayTeam}`}>
              {e.homeTeam} – {e.awayTeam}
            </span>
            <div className="spike-buttons">
              {SIGNS.map((s) => {
                const sf = { '1': e.sf1, 'X': e.sfX, '2': e.sf2 }[s];
                const isExcluded = excluded[e.eventNumber]?.includes(s);
                return (
                  <button
                    key={s}
                    type="button"
                    className={`spike-btn ${spikes[e.eventNumber] === s ? 'active' : ''} ${isExcluded ? 'excluded' : ''}`}
                    onClick={() => toggle(e.eventNumber, s)}
                    disabled={busy}
                    aria-pressed={spikes[e.eventNumber] === s || isExcluded}
                    title={[
                      sf != null ? `Svenska folket ${Math.round(Number(sf))} %` : null,
                      isExcluded ? 'Rödmarkerad — finns inte i någon rad' : null,
                    ].filter(Boolean).join(' · ') || undefined}
                  >
                    {s}
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </div>

      {tooMany && (
        <div className="spike-picker-warn">
          {count} spikar: radberäkningen fungerar, men AI-kupongen tillåter max {MAX_COUPON_SPIKES}.
        </div>
      )}
      {message && <div className="spike-picker-info">{message}</div>}
      {error && <div className="spike-picker-error">{error}</div>}
    </section>
  );
}
