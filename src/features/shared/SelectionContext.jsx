import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { DEFAULT_SELECTION, MAX_MATCHES } from '../matches/matchSelection';

/**
 * Matches selected for analysis (match ids, in the order they were picked) and the coupon built from them,
 * shared by /matcher and /analys. The selection is mirrored to localStorage; the coupon lives for the session.
 * Coupon: match id → index of the chosen market (0 = 1X2, 1 = BTTS, 2 = Över/Under 2,5).
 */

export const STORAGE_KEY = 'matchiq.selection';

/** Saved selection, or the default when nothing valid is saved (or storage is unavailable). */
export function loadSelection() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw == null) return DEFAULT_SELECTION;
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return DEFAULT_SELECTION;
    return [...new Set(parsed.filter((id) => typeof id === 'string'))].slice(0, MAX_MATCHES);
  } catch {
    return DEFAULT_SELECTION;
  }
}

function saveSelection(selected) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(selected));
  } catch {
    // Storage unavailable (private mode, blocked) — the selection just won't survive a reload
  }
}

/** Keeps only coupon picks whose match is still selected (the same object when nothing is removed). */
export function pruneCoupon(coupon, selected) {
  const kept = Object.entries(coupon).filter(([id]) => selected.includes(id));
  return kept.length === Object.keys(coupon).length ? coupon : Object.fromEntries(kept);
}

const SelectionContext = createContext(null);

export function SelectionProvider({ children }) {
  const [selected, setSelected] = useState(loadSelection);
  const [coupon, setCoupon] = useState({});

  useEffect(() => {
    saveSelection(selected);
    // A match that is deselected takes its pick out of the coupon
    setCoupon((c) => pruneCoupon(c, selected));
  }, [selected]);

  const value = useMemo(() => ({ selected, setSelected, coupon, setCoupon }), [selected, setSelected, coupon]);
  return <SelectionContext.Provider value={value}>{children}</SelectionContext.Provider>;
}

/** @returns {{ selected: string[], setSelected: Function, coupon: Record<string, number>, setCoupon: Function }} */
export function useSelection() {
  const ctx = useContext(SelectionContext);
  if (!ctx) throw new Error('useSelection must be used inside <SelectionProvider>');
  return ctx;
}
