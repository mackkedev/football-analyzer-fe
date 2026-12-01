import { afterEach, describe, expect, it, vi } from 'vitest';
import { STORAGE_KEY, loadSelection, pruneCoupon } from './SelectionContext';

function stubStorage(value) {
  vi.stubGlobal('localStorage', { getItem: (k) => (k === STORAGE_KEY ? value : null), setItem: () => {} });
}

describe('selection storage and coupon', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('starts empty when nothing is saved', () => {
    stubStorage(null);
    expect(loadSelection()).toEqual([]);
  });

  it('restores the saved order, dropping junk, duplicates and anything over the limit', () => {
    stubStorage(JSON.stringify(['f7', 'f2', 7, 'f2', ...Array.from({ length: 12 }, (_, i) => `x${i}`)]));
    const loaded = loadSelection();
    expect(loaded.slice(0, 3)).toEqual(['f7', 'f2', 'x0']);
    expect(loaded).toHaveLength(10);
  });

  it('falls back to the default on broken JSON or unavailable storage', () => {
    stubStorage('{oops');
    expect(loadSelection()).toEqual([]);
    vi.stubGlobal('localStorage', { getItem: () => { throw new Error('blocked'); } });
    expect(loadSelection()).toEqual([]);
  });

  it('a deselected match takes its pick out of the coupon', () => {
    const coupon = { f1: 0, f2: 1, f3: 2 };
    expect(pruneCoupon(coupon, ['f1', 'f3', 'f7'])).toEqual({ f1: 0, f3: 2 });
    expect(pruneCoupon(coupon, ['f1', 'f2', 'f3'])).toBe(coupon); // unchanged → same object, no re-render
  });
});
