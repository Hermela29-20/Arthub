import { useCallback, useEffect, useRef, useState } from "react";

/**
 * Runs `fn(signal)` whenever `key` changes and tracks the result.
 *
 * - Stale requests are aborted, so a slow response can never overwrite a newer one.
 * - Previous data stays available while a new request is in flight, which keeps
 *   lists from flashing empty while the user types in a search box.
 * - `reload()` re-runs the request on demand.
 */
export function useAsync(fn, key) {
  const fnRef = useRef(fn);
  const [tick, setTick] = useState(0);
  const [result, setResult] = useState({
    requestKey: null,
    data: null,
    error: null,
  });

  useEffect(() => {
    fnRef.current = fn;
  });

  const requestKey = `${JSON.stringify(key)}#${tick}`;

  useEffect(() => {
    const controller = new AbortController();
    fnRef
      .current(controller.signal)
      .then((data) => {
        if (!controller.signal.aborted) {
          setResult({ requestKey, data, error: null });
        }
      })
      .catch((error) => {
        if (controller.signal.aborted || error.name === "AbortError") return;
        setResult((prev) => ({ requestKey, data: prev.data, error }));
      });
    return () => controller.abort();
  }, [requestKey]);

  const reload = useCallback(() => setTick((t) => t + 1), []);
  const settled = result.requestKey === requestKey;

  return {
    data: result.data,
    error: settled ? result.error : null,
    loading: !settled,
    reload,
  };
}
