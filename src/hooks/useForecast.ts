import { useCallback, useEffect, useState } from 'react';
import { loadForecast, type ForecastResult } from '@/services/weather';

export function useForecast() {
  const [data, setData] = useState<ForecastResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async (force = false) => {
    setLoading(true);
    try {
      setData(await loadForecast(force));
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Hava durumu alınamadı');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  return { data, error, loading, refresh };
}
