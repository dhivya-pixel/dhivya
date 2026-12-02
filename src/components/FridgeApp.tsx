import { useState } from 'react';
import { supabase } from '../lib/supabase';
import type { FridgeItem, Category, Reminder } from '../lib/types';
import { useFridge } from '../hooks/useFridge';
import { useNotifications } from '../hooks/useNotifications';
import { CATEGORIES, categoryMeta, expiryState, daysUntil, cookedHoursLeft, timeAgo, SAFE_COOKED_HOURS } from '../lib/types';
import { analyzeFridge, localAlerts, type AiAnalysis } from '../lib/ai';
import ItemForm from './ItemForm';
import ReminderForm from './ReminderForm';
import AiPanel from './AiPanel';
import { ConnectionBanner, useConnection, RetryButton } from './Connection';
import {
  Refrigerator, LayoutGrid, Bell, Plus, Sparkles, Trash2,
  AlertTriangle, Clock, ArrowLeft, CheckCircle2, Timer,
} from 'lucide-react';

type Tab = 'fridge' | 'categories' | 'reminders';

export default function FridgeApp() {
  const { items, reminders, loading, error, refetch } = useFridge();
  const online = useConnection();
  const [tab, setTab] = useState<Tab>('fridge');
  const [showItemForm, setShowItemForm] = useState(false);
  const [showReminderForm, setShowReminderForm] = useState(false);
  const [selectedCat, setSelectedCat] = useState<Category | null>(null);
  const [analysis, setAnalysis] = useState<AiAnalysis | null>(null);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [showAi, setShowAi] = useState(false);

  useNotifications(items, reminders);

  const addItem = async (item: {
    name: string;
    category: Category;
    quantity: number;
    unit: string;
    expiry_date: string | null;
    cooked_at: string | null;
    note: string | null;
  }) => {
    await supabase.from('fridge_items').insert(item);
    refetch();
  };

  const deleteItem = async (id: string) => {
    await supabase.from('fridge_items').delete().eq('id', id);
    refetch();
  };

  const addReminder = async (title: string, dueAt: string, itemId: string | null) => {
    await supabase.from('fridge_reminders').insert({ title, due_at: dueAt, item_id: itemId });
    refetch();
  };

  const completeReminder = async (id: string) => {
    await supabase.from('fridge_reminders').update({ done: true }).eq('id', id);
    refetch();
  };

  const deleteReminder = async (id: string) => {
    await supabase.from('fridge_reminders').delete().eq('id', id);
    refetch();
  };

  const runAi = async () => {
    setAiLoading(true);
    setAiError(null);
    try {
      const result = await analyzeFridge(items);
      setAnalysis(result);
    } catch {
      setAnalysis({
        suggestions: [],
        alerts: localAlerts(items),
        insights: ['AI analysis is unavailable right now — showing basic checks only.'],
      });
    } finally {
      setAiLoading(false);
    }
  };

  const openAi = () => {
    setShowAi(true);
    runAi();
  };

  const activeReminders = reminders.filter((r) => !r.done);
  const expiredCount = items.filter((i) => expiryState(i) === 'expired').length;
  const soonCount = items.filter((i) => expiryState(i) === 'soon').length;
  const cookedCount = items.filter((i) => i.cooked_at !== null).length;

  const catItems = selectedCat ? items.filter((i) => i.category === selectedCat) : [];

  const badge = (st: 'expired' | 'soon' | 'ok' | null) => {
    if (!st) return null;
    if (st === 'expired')
      return <span className="text-xs bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-300 px-2 py-0.5 rounded-full">expired</span>;
    if (st === 'soon')
      return <span className="text-xs bg-amber-100 dark:bg-amber-900/30 text-amber-700 dark:text-amber-300 px-2 py-0.5 rounded-full">expires soon</span>;
    return null;
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 pb-20">
      {/* Header */}
      <header className="bg-slate-900 text-white px-4 pt-6 pb-5 rounded-b-3xl sticky top-0 z-40">
        <div className="max-w-lg mx-auto">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <Refrigerator size={22} className="text-emerald-400" />
              <h1 className="text-lg font-semibold">SmartFridge AI</h1>
            </div>
            <div className="flex items-center gap-1">
              <button onClick={() => setShowReminderForm(true)} className="p-2 rounded-full hover:bg-slate-800" aria-label="Add reminder">
                <Bell size={20} />
                {activeReminders.length > 0 && (
                  <span className="absolute -mt-6 ml-3 bg-amber-500 text-[10px] rounded-full px-1.5">{activeReminders.length}</span>
                )}
              </button>
              <button onClick={() => setShowItemForm(true)} className="p-2 rounded-full hover:bg-slate-800" aria-label="Add item">
                <Plus size={22} />
              </button>
            </div>
          </div>
          <ConnectionBanner online={online} fridgeIp={null} />
          <div className="flex gap-2 mt-3">
            <button
              onClick={openAi}
              className="flex-1 flex items-center justify-center gap-2 bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-medium py-2 rounded-xl transition-colors"
            >
              <Sparkles size={16} />
              Analyze Fridge
            </button>
          </div>
          <div className="flex gap-4 mt-3 text-xs text-slate-300">
            <span>{items.length} items</span>
            {expiredCount > 0 && <span className="text-red-400">{expiredCount} expired</span>}
            {soonCount > 0 && <span className="text-amber-400">{soonCount} expiring</span>}
            {cookedCount > 0 && <span>{cookedCount} cooked</span>}
          </div>
        </div>
      </header>

      <main className="max-w-lg mx-auto px-4 pt-4">
        {loading && <p className="text-center text-slate-500 py-10">Loading fridge...</p>}
        {error && !loading && (
          <div className="text-center py-10">
            <p className="text-red-600 dark:text-red-400 text-sm mb-2">{error}</p>
            <RetryButton onClick={refetch} />
          </div>
        )}

        {!loading && !error && (
          <>
            {/* FRIDGE TAB */}
            {tab === 'fridge' && (
              <div className="space-y-3">
                {items.length === 0 && (
                  <div className="text-center py-16 text-slate-500">
                    <Refrigerator size={48} className="mx-auto mb-3 text-slate-300 dark:text-slate-700" />
                    <p className="text-sm">Your fridge is empty.</p>
                    <p className="text-xs mt-1">Tap + to add your first item.</p>
                  </div>
                )}
                {items.map((i) => {
                  const meta = categoryMeta(i.category);
                  const hLeft = cookedHoursLeft(i);
                  return (
                    <div key={i.id} className="bg-white dark:bg-slate-900 rounded-2xl p-4 shadow-sm flex items-start gap-3">
                      <div className={`w-10 h-10 rounded-xl ${meta.color} flex items-center justify-center text-lg shrink-0`}>
                        {meta.icon}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <p className="font-medium text-slate-900 dark:text-white">{i.name}</p>
                          {badge(expiryState(i))}
                        </div>
                        <p className="text-xs text-slate-500 mt-0.5">
                          {i.quantity} {i.unit}
                          {i.expiry_date && ` · expiry ${i.expiry_date}`}
                          {` · added ${timeAgo(i.added_at)}`}
                        </p>
                        {i.cooked_at && (
                          <p className={`text-xs mt-1 flex items-center gap-1 ${hLeft <= 0 ? 'text-red-600 dark:text-red-400' : 'text-emerald-700 dark:text-emerald-400'}`}>
                            <Timer size={12} />
                            {hLeft > 0
                              ? `Cooked ${timeAgo(i.cooked_at)} · ~${Math.round(hLeft)}h of safe time left`
                              : `Cooked over ${SAFE_COOKED_HOURS}h ago — unsafe`}
                          </p>
                        )}
                        {i.note && <p className="text-xs text-slate-500 italic mt-1">"{i.note}"</p>}
                      </div>
                      <button
                        onClick={() => deleteItem(i.id)}
                        className="p-2 text-slate-400 hover:text-red-500"
                        aria-label={`Remove ${i.name}`}
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  );
                })}
              </div>
            )}

            {/* CATEGORIES TAB */}
            {tab === 'categories' && !selectedCat && (
              <div className="grid grid-cols-3 gap-3">
                {CATEGORIES.map((c) => {
                  const count = items.filter((i) => i.category === c.key).length;
                  return (
                    <button
                      key={c.key}
                      onClick={() => setSelectedCat(c.key)}
                      className="bg-white dark:bg-slate-900 rounded-2xl p-4 shadow-sm flex flex-col items-center gap-2 hover:shadow-md transition-shadow"
                    >
                      <span className="text-3xl">{c.icon}</span>
                      <span className="text-xs font-medium text-slate-900 dark:text-white text-center">{c.label}</span>
                      <span className={`text-xs ${count > 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-400'}`}>
                        {count} item{count === 1 ? '' : 's'}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}

            {tab === 'categories' && selectedCat && (
              <div>
                <button
                  onClick={() => setSelectedCat(null)}
                  className="flex items-center gap-1.5 text-sm text-slate-600 dark:text-slate-300 mb-3 hover:text-emerald-600"
                >
                  <ArrowLeft size={16} /> All categories
                </button>
                <h2 className="text-lg font-semibold text-slate-900 dark:text-white mb-3">
                  {categoryMeta(selectedCat).icon} {categoryMeta(selectedCat).label}
                </h2>
                {catItems.length === 0 ? (
                  <p className="text-sm text-slate-500 py-8 text-center">Nothing in this category yet.</p>
                ) : (
                  <div className="space-y-2">
                    {catItems.map((i) => {
                      const st = expiryState(i);
                      return (
                        <div key={i.id} className="bg-white dark:bg-slate-900 rounded-xl px-4 py-3 shadow-sm flex items-center justify-between">
                          <div>
                            <div className="flex items-center gap-2">
                              <p className="font-medium text-slate-900 dark:text-white text-sm">{i.name}</p>
                              {badge(st)}
                            </div>
                            <p className="text-xs text-slate-500">
                              {i.quantity} {i.unit}
                              {i.expiry_date && ` · ${st === 'expired' ? `expired ${-daysUntil(i.expiry_date)}d ago` : st === 'soon' ? `expires in ${daysUntil(i.expiry_date)}d` : `expiry ${i.expiry_date}`}`}
                            </p>
                          </div>
                          <button onClick={() => deleteItem(i.id)} className="p-2 text-slate-400 hover:text-red-500">
                            <Trash2 size={15} />
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {/* REMINDERS TAB */}
            {tab === 'reminders' && (
              <div className="space-y-3">
                <button
                  onClick={() => setShowReminderForm(true)}
                  className="w-full flex items-center justify-center gap-2 border-2 border-dashed border-slate-300 dark:border-slate-700 text-slate-500 dark:text-slate-400 rounded-2xl py-3 text-sm hover:border-emerald-500 hover:text-emerald-600 transition-colors"
                >
                  <Plus size={16} /> New Reminder
                </button>
                {reminders.length === 0 && (
                  <p className="text-sm text-slate-500 text-center py-8">No reminders yet.</p>
                )}
                {reminders.map((r) => (
                  <div key={r.id} className={`bg-white dark:bg-slate-900 rounded-2xl p-4 shadow-sm flex items-center gap-3 ${r.done ? 'opacity-50' : ''}`}>
                    <button onClick={() => !r.done && completeReminder(r.id)} aria-label="Complete reminder">
                      <CheckCircle2 size={22} className={r.done ? 'text-emerald-500' : 'text-slate-300 dark:text-slate-600 hover:text-emerald-500'} />
                    </button>
                    <div className="flex-1 min-w-0">
                      <p className={`text-sm ${r.done ? 'line-through text-slate-400' : 'text-slate-900 dark:text-white'}`}>{r.title}</p>
                      <p className="text-xs text-slate-500 flex items-center gap-1">
                        <Clock size={11} />
                        {new Date(r.due_at).toLocaleString()}
                      </p>
                    </div>
                    <button onClick={() => deleteReminder(r.id)} className="p-2 text-slate-400 hover:text-red-500">
                      <Trash2 size={15} />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </>
        )}
      </main>

      {/* Bottom Nav */}
      <nav className="fixed bottom-0 inset-x-0 bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 flex justify-around py-2 z-40">
        {([
          { key: 'fridge', icon: Refrigerator, label: 'Fridge' },
          { key: 'categories', icon: LayoutGrid, label: 'Categories' },
          { key: 'reminders', icon: Bell, label: 'Reminders' },
        ] as const).map((t) => (
          <button
            key={t.key}
            onClick={() => { setTab(t.key); setSelectedCat(null); }}
            className={`flex flex-col items-center gap-0.5 px-6 py-1 text-xs ${
              tab === t.key ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-400'
            }`}
          >
            <t.icon size={22} />
            {t.label}
            {t.key === 'reminders' && activeReminders.length > 0 && (
              <span className="absolute mt-[-34px] ml-5 bg-amber-500 text-white text-[9px] rounded-full px-1">{activeReminders.length}</span>
            )}
          </button>
        ))}
      </nav>

      <ItemForm open={showItemForm} onClose={() => setShowItemForm(false)} onSave={addItem} />
      <ReminderForm open={showReminderForm} onClose={() => setShowReminderForm(false)} onSave={addReminder} />
      {showAi && (
        <AiPanel analysis={analysis} loading={aiLoading} error={aiError} onRun={runAi} onClose={() => setShowAi(false)} />
      )}
    </div>
  );
}
