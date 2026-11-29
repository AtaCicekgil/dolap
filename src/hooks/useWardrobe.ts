import { useCallback, useEffect, useState } from 'react';
import { listItems, listSavedOutfits, subscribe, type SavedOutfit } from '@/db/repo';
import type { Item } from '@/domain/types';

/** Dolaptaki parçaları yükler; veri değişince kendiliğinden yenilenir. */
export function useItems() {
  const [items, setItems] = useState<Item[]>([]);
  const [loading, setLoading] = useState(true);
  const load = useCallback(async () => {
    setItems(await listItems());
    setLoading(false);
  }, []);
  useEffect(() => {
    load();
    return subscribe(load);
  }, [load]);
  return { items, loading, reload: load };
}

export function useSavedOutfits() {
  const [saved, setSaved] = useState<SavedOutfit[]>([]);
  const load = useCallback(async () => setSaved(await listSavedOutfits()), []);
  useEffect(() => {
    load();
    return subscribe(load);
  }, [load]);
  return saved;
}
