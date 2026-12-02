import { useCallback, useEffect, useRef, useState } from 'react';
import type { FridgeItem, Reminder } from '../lib/types';
import { supabase } from '../lib/supabase';

export function useFridge() {
  const [items, setItems] = useState<FridgeItem[]>([]);
  const [reminders, setReminders] = useState<Reminder[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const channelRef = useRef<ReturnType<typeof supabase.channel> | null>(null);

  const load = useCallback(async () => {
    const [itemsRes, remindersRes] = await Promise.all([
      supabase.from('fridge_items').select('*').order('added_at', { ascending: false }),
      supabase.from('fridge_reminders').select('*').order('due_at', { ascending: true }),
    ]);
    if (itemsRes.error || remindersRes.error) {
      setError('Could not load your fridge data. Please try again.');
    } else {
      setItems(itemsRes.data as FridgeItem[]);
      setReminders(remindersRes.data as Reminder[]);
      setError(null);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    load();

    channelRef.current = supabase
      .channel('fridge-live')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'fridge_items' },
        () => load()
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'fridge_reminders' },
        () => load()
      )
      .subscribe();

    return () => {
      if (channelRef.current) supabase.removeChannel(channelRef.current);
    };
  }, [load]);

  const refetch = useCallback(() => {
    setLoading(true);
    load();
  }, [load]);

  return { items, reminders, loading, error, refetch };
}
