export type Category =
  | 'fruits'
  | 'veggies'
  | 'packed_items'
  | 'greens'
  | 'drinks'
  | 'chocolates'
  | 'ice_cream'
  | 'meat'
  | 'cooked';

export interface FridgeItem {
  id: string;
  name: string;
  category: Category;
  quantity: number;
  unit: string;
  expiry_date: string | null;
  added_at: string;
  cooked_at: string | null;
  note: string | null;
  reminder_at: string | null;
}

export interface Reminder {
  id: string;
  item_id: string | null;
  title: string;
  due_at: string;
  done: boolean;
}

export const CATEGORIES: {
  key: Category;
  label: string;
  icon: string;
  color: string;
}[] = [
  { key: 'fruits', label: 'Fruits', icon: '🍎', color: 'bg-rose-500' },
  { key: 'veggies', label: 'Veggies', icon: '🥕', color: 'bg-orange-500' },
  { key: 'packed_items', label: 'Packed Items', icon: '📦', color: 'bg-amber-500' },
  { key: 'greens', label: 'Greens', icon: '🥬', color: 'bg-lime-600' },
  { key: 'drinks', label: 'Drinks', icon: '🥤', color: 'bg-sky-500' },
  { key: 'chocolates', label: 'Chocolates', icon: '🍫', color: 'bg-amber-700' },
  { key: 'ice_cream', label: 'Ice Cream', icon: '🍨', color: 'bg-cyan-500' },
  { key: 'meat', label: 'Meat', icon: '🥩', color: 'bg-red-600' },
  { key: 'cooked', label: 'Cooked Items', icon: '🍲', color: 'bg-emerald-600' },
];

export const SAFE_COOKED_HOURS = 48;

export function categoryMeta(key: Category) {
  return CATEGORIES.find((c) => c.key === key) ?? CATEGORIES[0];
}

export function daysUntil(dateStr: string): number {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const d = new Date(dateStr + 'T00:00:00');
  return Math.round((d.getTime() - today.getTime()) / 86400000);
}

export function expiryState(item: FridgeItem): 'expired' | 'soon' | 'ok' | null {
  if (!item.expiry_date) return null;
  const d = daysUntil(item.expiry_date);
  if (d < 0) return 'expired';
  if (d <= 2) return 'soon';
  return 'ok';
}

export function cookedHoursLeft(item: FridgeItem): number {
  if (!item.cooked_at) return 0;
  const cooked = new Date(item.cooked_at).getTime();
  return SAFE_COOKED_HOURS - (Date.now() - cooked) / 3600000;
}

export function timeAgo(iso: string): string {
  const mins = Math.floor((Date.now() - new Date(iso).getTime()) / 60000);
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins}m ago`;
  const h = Math.floor(mins / 60);
  if (h < 24) return `${h}h ago`;
  return `${Math.floor(h / 24)}d ago`;
}
