import { useCallback, useEffect, useRef } from 'react';

type TimerId = ReturnType<typeof setTimeout>;

/**
 * setTimeout that cancels itself when the component unmounts.
 *
 *   const later = useSafeTimeout();
 *   later(() => setCopied(false), 1800);      // never fires after the screen is gone
 *   const cancel = later(...); cancel();      // or cancel one explicitly
 *
 * Use it for callbacks that set state, focus an input, scroll a ref, or navigate, so a delayed
 * callback can't run against a screen that has already closed. `later` is stable across renders.
 */
export function useSafeTimeout() {
  const timers = useRef<Set<TimerId>>(new Set());

  useEffect(() => {
    const set = timers.current;
    return () => {
      set.forEach(clearTimeout);
      set.clear();
    };
  }, []);

  return useCallback((fn: () => void, ms: number) => {
    const id = setTimeout(() => {
      timers.current.delete(id);
      fn();
    }, ms);
    timers.current.add(id);
    return () => {
      clearTimeout(id);
      timers.current.delete(id);
    };
  }, []);
}
