import { useEffect, useState } from "react";

/** Drawn a few at a time, so that the picture beside never freezes. */
export function useDrawn(count: number, ready: boolean) {
  const [n, setN] = useState(0);
  useEffect(() => {
    if (!ready || n >= count) return;
    const t = setTimeout(() => setN(n + 2), 16);
    return () => clearTimeout(t);
  }, [n, count, ready]);
  return ready ? n : 0;
}
