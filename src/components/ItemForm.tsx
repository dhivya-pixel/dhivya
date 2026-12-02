import { useState } from 'react';
import { X, Plus } from 'lucide-react';
import type { Category } from '../lib/types';
import { CATEGORIES } from '../lib/types';

interface Props {
  open: boolean;
  onClose: () => void;
  onSave: (item: {
    name: string;
    category: Category;
    quantity: number;
    unit: string;
    expiry_date: string | null;
    cooked_at: string | null;
    note: string | null;
  }) => Promise<void>;
}

const UNITS = ['pcs', 'g', 'kg', 'ml', 'L', 'pack'];

export default function ItemForm({ open, onClose, onSave }: Props) {
  const [name, setName] = useState('');
  const [category, setCategory] = useState<Category>('fruits');
  const [quantity, setQuantity] = useState('1');
  const [unit, setUnit] = useState('pcs');
  const [expiry, setExpiry] = useState('');
  const [isCooked, setIsCooked] = useState(false);
  const [note, setNote] = useState('');
  const [saving, setSaving] = useState(false);

  if (!open) return null;

  const submit = async () => {
    if (!name.trim()) return;
    setSaving(true);
    try {
      await onSave({
        name: name.trim(),
        category,
        quantity: Number(quantity) || 1,
        unit,
        expiry_date: expiry || null,
        cooked_at: isCooked ? new Date().toISOString() : null,
        note: note.trim() || null,
      });
      setName('');
      setExpiry('');
      setNote('');
      setIsCooked(false);
      setQuantity('1');
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 p-0 sm:p-4">
      <div className="bg-white dark:bg-slate-900 w-full sm:max-w-md rounded-t-2xl sm:rounded-2xl p-5 max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold text-slate-900 dark:text-white">Add Item</h2>
          <button onClick={onClose} className="p-2 rounded-full hover:bg-slate-100 dark:hover:bg-slate-800">
            <X size={20} className="text-slate-500" />
          </button>
        </div>

        <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Name</label>
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="e.g. Greek Yogurt"
          className="w-full border border-slate-300 dark:border-slate-700 rounded-lg px-3 py-2 mb-4 bg-transparent text-slate-900 dark:text-white"
        />

        <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Category</label>
        <div className="grid grid-cols-3 gap-2 mb-4">
          {CATEGORIES.map((c) => (
            <button
              key={c.key}
              onClick={() => setCategory(c.key)}
              className={`flex flex-col items-center gap-1 px-2 py-2 rounded-lg text-xs border transition-colors ${
                category === c.key
                  ? 'border-emerald-500 bg-emerald-50 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-300'
                  : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
              }`}
            >
              <span className="text-lg">{c.icon}</span>
              {c.label}
            </button>
          ))}
        </div>

        <div className="flex gap-2 mb-4">
          <div className="flex-1">
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Qty</label>
            <input
              type="number"
              min="0"
              step="any"
              value={quantity}
              onChange={(e) => setQuantity(e.target.value)}
              className="w-full border border-slate-300 dark:border-slate-700 rounded-lg px-3 py-2 bg-transparent text-slate-900 dark:text-white"
            />
          </div>
          <div className="flex-1">
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Unit</label>
            <select
              value={unit}
              onChange={(e) => setUnit(e.target.value)}
              className="w-full border border-slate-300 dark:border-slate-700 rounded-lg px-3 py-2 bg-transparent text-slate-900 dark:text-white"
            >
              {UNITS.map((u) => (
                <option key={u} value={u}>{u}</option>
              ))}
            </select>
          </div>
        </div>

        <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Expiry date</label>
        <input
          type="date"
          value={expiry}
          onChange={(e) => setExpiry(e.target.value)}
          className="w-full border border-slate-300 dark:border-slate-700 rounded-lg px-3 py-2 mb-4 bg-transparent text-slate-900 dark:text-white"
        />

        <label className="flex items-center gap-2 mb-4 cursor-pointer">
          <input
            type="checkbox"
            checked={isCooked}
            onChange={(e) => setIsCooked(e.target.checked)}
            className="accent-emerald-600"
          />
          <span className="text-sm text-slate-700 dark:text-slate-300">
            This is cooked food (mark keeping time now)
          </span>
        </label>

        <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Note (optional)</label>
        <textarea
          value={note}
          onChange={(e) => setNote(e.target.value)}
          rows={2}
          placeholder="e.g. leftover pasta with tomato sauce"
          className="w-full border border-slate-300 dark:border-slate-700 rounded-lg px-3 py-2 mb-5 bg-transparent text-slate-900 dark:text-white"
        />

        <button
          onClick={submit}
          disabled={saving || !name.trim()}
          className="w-full flex items-center justify-center gap-2 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-medium py-2.5 rounded-lg transition-colors"
        >
          <Plus size={18} />
          {saving ? 'Saving...' : 'Add to Fridge'}
        </button>
      </div>
    </div>
  );
}
