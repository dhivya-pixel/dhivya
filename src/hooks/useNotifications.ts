import { useEffect, useRef } from 'react';
import type { FridgeItem, Reminder } from '../lib/types';
import {
  daysUntil,
  expiryState,
  cookedHoursLeft,
  SAFE_COOKED_HOURS,
} from '../lib/types';

function urlBase64ToUint8Array(base64: string): Uint8Array {
  const padding = '='.repeat((4 - (base64.length % 4)) % 4);
  const b64 = (base64 + padding).replace(/-/g, '+').replace(/_/g, '/');
  const raw = atob(b64);
  return Uint8Array.from([...raw].map((c) => c.charCodeAt(0)));
}

export function useNotifications(
  items: FridgeItem[],
  reminders: Reminder[]
) {
  const notifiedRef = useRef<Set<string>>(new Set());
  const firstRunRef = useRef(true);

  useEffect(() => {
    if (!('Notification' in window)) return;
    if (Notification.permission === 'default') {
      Notification.requestPermission();
    }
  }, []);

  useEffect(() => {
    if (!('Notification' in window) || Notification.permission !== 'granted') return;
    if (!('serviceWorker' in navigator)) return;

    (async () => {
      const reg = await navigator.serviceWorker.ready;
      let pushSub = await reg.pushManager.getSubscription();
      if (!pushSub && 'PushManager' in window) {
        try {
          const vapid = import.meta.env.VITE_VAPID_PUBLIC_KEY as string | undefined;
          pushSub = vapid
            ? await reg.pushManager.subscribe({
                userVisibleOnly: true,
                applicationServerKey: urlBase64ToUint8Array(vapid),
              })
            : await reg.pushManager.subscribe({ userVisibleOnly: true });
        } catch {
          return;
        }
      }

      const fire = (tag: string, title: string, body: string) => {
        if (notifiedRef.current.has(tag)) return;
        notifiedRef.current.add(tag);
        new Notification(title, { body, icon: '/icon.svg', tag });
      };

      const run = () => {
        for (const i of items) {
          const st = expiryState(i);
          if (st === 'expired') {
            fire(`exp-${i.id}`, `${i.name} has expired`, 'This item is past its expiry date. Please throw it out.');
          } else if (st === 'soon') {
            const d = daysUntil(i.expiry_date!);
            fire(`exp-${i.id}`, `${i.name} expires soon`, d === 0 ? 'It expires today. Use it now!' : `Only ${d} day${d === 1 ? '' : 's'} left.`);
          }
          if (i.cooked_at) {
            const h = cookedHoursLeft(i);
            if (h <= 0) {
              fire(`ck-${i.id}`, `${i.name} is no longer safe`, `Cooked food should not be kept beyond ${SAFE_COOKED_HOURS}h.`);
            } else if (h <= 12) {
              fire(`ck-${i.id}`, `Eat ${i.name} soon`, `Only ~${Math.round(h)}h of safe storage left.`);
            }
          }
        }
        for (const r of reminders) {
          if (r.done) continue;
          const due = new Date(r.due_at).getTime();
          if (due <= Date.now()) {
            fire(`rm-${r.id}`, 'Reminder', r.title);
          }
        }
        firstRunRef.current = false;
      };

      run();
      const iv = setInterval(run, 60000);
      return () => clearInterval(iv);
    })();
  }, [items, reminders]);
}
