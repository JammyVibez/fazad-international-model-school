import { useEffect, useRef } from 'react';
import { supabase } from './supabase';

/**
 * Subscribe to live Supabase postgres_changes events across one or more public tables.
 * Debounces bursts (such as bulk attendance saves) into a single callback invocation.
 */
export function useRealtimeTables(
  tables: string[],
  onChange: () => void,
  options?: { enabled?: boolean; debounceMs?: number },
): void {
  const enabled = options?.enabled ?? true;
  const debounceMs = options?.debounceMs ?? 150;
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;

  const tablesKey = tables.join(',');

  useEffect(() => {
    if (!enabled || !supabase || tables.length === 0) return;

    const client = supabase;
    let timer: number | undefined;
    const trigger = () => {
      if (timer !== undefined) window.clearTimeout(timer);
      timer = window.setTimeout(() => {
        onChangeRef.current();
      }, debounceMs);
    };

    const channelName = `fazad-rt-${tablesKey}-${Math.random().toString(36).slice(2, 8)}`;
    let channel = client.channel(channelName);
    for (const table of tables) {
      channel = channel.on(
        'postgres_changes',
        { event: '*', schema: 'public', table },
        trigger,
      );
    }
    channel.subscribe();

    return () => {
      if (timer !== undefined) window.clearTimeout(timer);
      void client.removeChannel(channel);
    };
  }, [enabled, debounceMs, tablesKey]); // eslint-disable-line react-hooks/exhaustive-deps
}
