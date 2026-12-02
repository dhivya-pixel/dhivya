import { useState } from 'react';
import { Sparkles, X, ChefHat, AlertTriangle, Lightbulb, RefreshCw } from 'lucide-react';
import type { AiAnalysis } from '../lib/ai';

interface Props {
  analysis: AiAnalysis | null;
  loading: boolean;
  error: string | null;
  onRun: () => void;
  onClose: () => void;
}

export default function AiPanel({ analysis, loading, error, onRun, onClose }: Props) {
  const [openRecipe, setOpenRecipe] = useState<string | null>(null);

  return (
    <div className="fixed inset-0 z-50 bg-black/50 flex items-end sm:items-center justify-center sm:p-4">
      <div className="bg-white dark:bg-slate-900 w-full sm:max-w-lg rounded-t-2xl sm:rounded-2xl max-h-[85vh] flex flex-col">
        <div className="flex items-center justify-between p-4 border-b border-slate-200 dark:border-slate-700">
          <h2 className="text-lg font-semibold text-slate-900 dark:text-white flex items-center gap-2">
            <Sparkles size={18} className="text-emerald-600" />
            AI Fridge Analysis
          </h2>
          <button onClick={onClose} className="p-2 rounded-full hover:bg-slate-100 dark:hover:bg-slate-800">
            <X size={20} className="text-slate-500" />
          </button>
        </div>

        <div className="overflow-y-auto p-4 flex-1">
          {loading && (
            <div className="flex flex-col items-center justify-center py-12 gap-3 text-slate-500">
              <RefreshCw size={28} className="animate-spin text-emerald-600" />
              <p className="text-sm">Analyzing your fridge...</p>
            </div>
          )}

          {!loading && error && (
            <div className="text-center py-8">
              <p className="text-red-600 dark:text-red-400 text-sm mb-4">{error}</p>
              <button
                onClick={onRun}
                className="px-4 py-2 bg-emerald-600 text-white rounded-lg text-sm hover:bg-emerald-700"
              >
                Try Again
              </button>
            </div>
          )}

          {!loading && !error && analysis && (
            <div className="space-y-5">
              {analysis.alerts.length > 0 && (
                <section>
                  <h3 className="flex items-center gap-2 text-sm font-semibold text-red-600 dark:text-red-400 mb-2">
                    <AlertTriangle size={16} /> Alerts
                  </h3>
                  <ul className="space-y-2">
                    {analysis.alerts.map((a, i) => (
                      <li key={i} className="bg-red-50 dark:bg-red-900/20 text-red-800 dark:text-red-300 text-sm rounded-lg px-3 py-2">
                        {a}
                      </li>
                    ))}
                  </ul>
                </section>
              )}

              <section>
                <h3 className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-white mb-2">
                  <ChefHat size={16} className="text-emerald-600" /> What you can cook
                </h3>
                {analysis.suggestions.length === 0 && (
                  <p className="text-sm text-slate-500">Add some items first and I'll suggest recipes.</p>
                )}
                <div className="space-y-2">
                  {analysis.suggestions.map((s, i) => (
                    <div key={i} className="border border-slate-200 dark:border-slate-700 rounded-xl overflow-hidden">
                      <button
                        onClick={() => setOpenRecipe(openRecipe === String(i) ? null : String(i))}
                        className="w-full text-left px-3 py-3 hover:bg-slate-50 dark:hover:bg-slate-800"
                      >
                        <p className="font-medium text-slate-900 dark:text-white text-sm">{s.title}</p>
                        <p className="text-xs text-slate-500 mt-0.5">{s.reason}</p>
                        {s.usesExpiring.length > 0 && (
                          <span className="inline-block mt-1 text-xs bg-amber-100 dark:bg-amber-900/30 text-amber-700 dark:text-amber-300 px-2 py-0.5 rounded-full">
                            uses soon-expiring: {s.usesExpiring.join(', ')}
                          </span>
                        )}
                      </button>
                      {openRecipe === String(i) && (
                        <div className="px-3 pb-3 border-t border-slate-100 dark:border-slate-800">
                          <p className="text-xs font-semibold text-slate-700 dark:text-slate-300 mt-3 mb-1">Ingredients</p>
                          <ul className="text-xs text-slate-600 dark:text-slate-400 list-disc pl-4 space-y-0.5">
                            {s.ingredients.map((ing, j) => <li key={j}>{ing}</li>)}
                          </ul>
                          <p className="text-xs font-semibold text-slate-700 dark:text-slate-300 mt-3 mb-1">Instructions</p>
                          <ol className="text-xs text-slate-600 dark:text-slate-400 list-decimal pl-4 space-y-1">
                            {s.instructions.map((step, j) => <li key={j}>{step}</li>)}
                          </ol>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </section>

              {analysis.insights.length > 0 && (
                <section>
                  <h3 className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-white mb-2">
                    <Lightbulb size={16} className="text-amber-500" /> Insights
                  </h3>
                  <ul className="space-y-2">
                    {analysis.insights.map((ins, i) => (
                      <li key={i} className="bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-sm rounded-lg px-3 py-2">
                        {ins}
                      </li>
                    ))}
                  </ul>
                </section>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
