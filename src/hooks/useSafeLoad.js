import { useCallback, useEffect, useRef, useState } from "react";

/**
 * Loads page data and never leaves the screen on a spinner: a rejection or a
 * load still running after `timeoutMs` becomes an error with a Retry button.
 */
export default function useSafeLoad(loader, deps = [], timeoutMs = 10000) {
  const loaderRef = useRef(loader);
  loaderRef.current = loader;

  const [state, setState] = useState({ data: null, loading: true, error: null });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let alive = true;
    setState((prev) => ({ ...prev, loading: true, error: null }));

    const timer = setTimeout(() => {
      if (!alive) return;
      setState((prev) =>
        prev.loading
          ? {
              ...prev,
              loading: false,
              error: "This is taking longer than expected. Check your connection and try again.",
            }
          : prev,
      );
    }, timeoutMs);

    (async () => {
      try {
        const data = await loaderRef.current();
        if (!alive) return;
        clearTimeout(timer);
        setState({ data, loading: false, error: null });
      } catch (error) {
        if (!alive) return;
        clearTimeout(timer);
        setState({
          data: null,
          loading: false,
          error: error?.message || "Something went wrong while loading this page.",
        });
      }
    })();

    return () => {
      alive = false;
      clearTimeout(timer);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [attempt, timeoutMs, ...deps]);

  const reload = useCallback(() => setAttempt((value) => value + 1), []);

  return { ...state, reload };
}