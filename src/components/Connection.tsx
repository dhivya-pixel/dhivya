import { useState } from 'react';
import { Wifi, CloudOff, RefreshCw } from 'lucide-react';

export function useConnection() {
  const [online, setOnline] = useState(navigator.onLine);

  useState(() => {
    window.addEventListener('online', () => setOnline(true));
    window.addEventListener('offline', () => setOnline(false));
  });

  return online;
}

export function ConnectionBanner({ online, fridgeIp }: { online: boolean; fridgeIp: string | null }) {
  if (!online) {
    return (
      <div className="flex items-center gap-2 bg-red-50 dark:bg-red-900/20 text-red-700 dark:text-red-300 text-xs px-3 py-2 rounded-xl">
        <CloudOff size={14} />
        No WiFi — showing saved data. Alerts will resume when reconnected.
      </div>
    );
  }
  return (
    <div className="flex items-center gap-2 bg-emerald-50 dark:bg-emerald-900/20 text-emerald-700 dark:text-emerald-300 text-xs px-3 py-2 rounded-xl">
      <Wifi size={14} />
      {fridgeIp
        ? `Connected to fridge hub at ${fridgeIp}`
        : 'WiFi connected — fridge hub not detected yet. Add items manually for now.'}
    </div>
  );
}

export function RetryButton({ onClick }: { onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      className="flex items-center gap-1.5 text-xs text-emerald-600 dark:text-emerald-400 hover:underline"
    >
      <RefreshCw size={12} /> Retry
    </button>
  );
}
