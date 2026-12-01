import { useCallback, useEffect, useState } from 'react';
import { loadWeekendMatches } from './weekendData';
import { useSelection } from './SelectionContext';

/**
 * The weekend's matches for the MATCHIQ pages, plus loading/error state. Once loaded, selected ids that are no
 * longer among the matches (e.g. last weekend's) are dropped from the selection.
 */
export default function useWeekendMatches() {
  const [matches, setMatches] = useState(null); // null = loading
  const [error, setError] = useState(null);
  const { setSelected } = useSelection();

  const load = useCallback((force = false) => {
    setError(null);
    loadWeekendMatches({ force })
      .then((list) => {
        setMatches(list);
        const ids = new Set(list.map((m) => m.id));
        setSelected((s) => (s.every((id) => ids.has(id)) ? s : s.filter((id) => ids.has(id))));
      })
      .catch((err) => setError(err.response?.data?.message || err.message || 'Kunde inte hämta matcherna.'));
  }, [setSelected]);

  useEffect(() => { load(); }, [load]);

  return { matches, error, reload: () => load(true) };
}
