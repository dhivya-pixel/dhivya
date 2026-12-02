import { useState } from 'react';
import { X, Bell } from 'lucide-react';

interface Props {
  open: boolean;
  onClose: () => void;
  onSave: (title: string, dueAt: string, itemId: string | null) => Promise<void>;
}

export default function ReminderForm({ open, onClose, onSave }: Props) {
  const [title, setTitle] = useState('');
  const [dueAt, setDueAt] = useState('');
  const [saving, setSaving] = useState(false);

  if (!open) return null;

  const submit = async () => {
    if (!title.trim() || !dueAt) return;
    setSaving(true);
    try {
      await onSave(title.trim(), new Date(dueAt).toISOString(), null);
      setTitle('');
      setDueAt('');
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 p-0 sm:p-4">
      <div className="bg-white dark:bg-slate-900 w-full sm:max-w-md rounded-t-2xl sm:rounded-2xl p-5">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold text-slate-900 dark:text-white flex items-center gap-2">
            <Bell size={18} className="text-emerald-600" />
            New Reminder
          </h2>
          <button onClick={onClose} className="p-2 rounded-full hover:bg-slate-100 dark:hover:bg-slate-800">
            <X size={20} className="text-slate-500" />
          </button>
        </div>

        <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">What to remember</label>
        <input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="e.g. Use leftover rice tonight"
          className="w-full border border-slate-300 dark:border-slate-700 rounded-lg px-3 py-2 mb-4 bg-transparent text-slate-900 dark:text-white"
        />

        <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">When</label>
        <input
          type="datetime-local"
          value={dueAt}
          onChange={(e) => setDueAt(e.target.value)}
          className="w-full border border-slate-300 dark:border-slate-700 rounded-lg px-3 py-2 mb-5 bg-transparent text-slate-900 dark:text-white"
        />

        <button
          onClick={submit}
          disabled={saving || !title.trim() || !dueAt}
          className="w-full bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-medium py-2.5 rounded-lg transition-colors"
        >
          {saving ? 'Saving...' : 'Set Reminder'}
        </button>
      </div>
    </div>
  );
}
