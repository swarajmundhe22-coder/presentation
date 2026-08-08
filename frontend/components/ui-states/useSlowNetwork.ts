"use client";
// ============================================================
// useSlowNetwork — Detects slow network and provides timeout tracking
// ============================================================

import { useState, useEffect, useRef, useCallback } from "react";

export interface UseSlowNetworkReturn {
  isSlow: boolean;
  elapsed: number;
  startTracking: () => void;
  stopTracking: () => void;
  reset: () => void;
}

export function useSlowNetwork(thresholdMs = 2000): UseSlowNetworkReturn {
  const [isSlow, setIsSlow] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const startTime = useRef<number>(0);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const stopTracking = useCallback(() => {
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
    startTime.current = 0;
  }, []);

  const reset = useCallback(() => {
    stopTracking();
    setIsSlow(false);
    setElapsed(0);
  }, [stopTracking]);

  const startTracking = useCallback(() => {
    reset();
    startTime.current = Date.now();
    setIsSlow(false);
    intervalRef.current = setInterval(() => {
      const now = Date.now();
      const diff = now - startTime.current;
      setElapsed(diff);
      if (diff > thresholdMs) setIsSlow(true);
    }, 100);
  }, [thresholdMs, reset]);

  useEffect(() => {
    return () => { if (intervalRef.current) clearInterval(intervalRef.current); };
  }, []);

  return { isSlow, elapsed, startTracking, stopTracking, reset };
}
