import { useState, useEffect, useRef } from "react";
import type { MetricsData, ApiHealthData, RuntimeData } from "@/types/metrics";

const POLL_MS = 4000;

async function fetchJson<T>(url: string): Promise<T | null> {
  try {
    const res = await fetch(url, { cache: "no-store" });
    if (!res.ok) return null;
    return res.json() as Promise<T>;
  } catch {
    return null;
  }
}

export function useMissionData(): RuntimeData {
  const [data, setData] = useState<RuntimeData>({
    metrics: null,
    health: null,
    systemFlags: null,
  });

  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    let disposed = false;

    async function poll() {
      if (disposed) return;
      const [metrics, health, system] = await Promise.all([
        fetchJson<MetricsData>("/api/metrics"),
        fetchJson<ApiHealthData>("/api/health"),
        fetchJson<{ system_flags: RuntimeData["systemFlags"] }>("/api/system"),
      ]);

      if (!disposed) {
        setData({
          metrics,
          health,
          systemFlags: system?.system_flags ?? null,
        });
      }
    }

    poll();
    timerRef.current = setInterval(poll, POLL_MS);

    return () => {
      disposed = true;
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, []);

  return data;
}
