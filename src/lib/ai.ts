import type { FridgeItem } from './types';
import { categoryMeta, daysUntil, cookedHoursLeft, SAFE_COOKED_HOURS } from './types';

export interface CookingSuggestion {
  title: string;
  reason: string;
  ingredients: string[];
  instructions: string[];
  usesExpiring: string[];
}

export interface AiAnalysis {
  suggestions: CookingSuggestion[];
  alerts: string[];
  insights: string[];
}

const SYSTEM_PROMPT = `You are SmartFridge AI, a cooking assistant. You receive the current
inventory of a household fridge as JSON. You return STRICT JSON only, no markdown fences,
matching this TypeScript type:

{
  "suggestions": [{ "title": string, "reason": string, "ingredients": string[], "instructions": string[], "usesExpiring": string[] }],
  "alerts": string[],
  "insights": string[]
}

Rules:
- suggestions: 2-4 recipes the user can realistically cook from these items. Prefer recipes
  that use items expiring soon. instructions must be clear numbered cooking steps (5-8 steps).
  usesExpiring lists the names of soon-expiring items the recipe uses.
- alerts: short warnings about expired items, items expiring within 2 days, and cooked food
  that has been stored for a long time. Empty array if none.
- insights: 1-3 short observations about the fridge (variety, restocking ideas, storage tips).
- Write in simple, friendly English. Never invent items that are not in the inventory.`;

function itemLine(i: FridgeItem): string {
  const parts: string[] = [`${i.quantity} ${i.unit} ${i.name}`];
  parts.push(`category=${categoryMeta(i.category).label}`);
  if (i.expiry_date) {
    const d = daysUntil(i.expiry_date);
    parts.push(d < 0 ? `EXPIRED ${-d}d ago` : `expires in ${d}d`);
  }
  if (i.cooked_at) {
    const h = cookedHoursLeft(i);
    parts.push(
      h <= 0
        ? `COOKED FOOD UNSAFE (over ${SAFE_COOKED_HOURS}h old)`
        : `cooked, ~${Math.round(h)}h of safe storage left`
    );
  }
  if (i.note) parts.push(`note: ${i.note}`);
  return `- ${parts.join('; ')}`;
}

export async function analyzeFridge(items: FridgeItem[]): Promise<AiAnalysis> {
  const inventory = items.map(itemLine).join('\n') || '(fridge is empty)';

  const res = await fetch(
    `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/fridge-ai`,
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${import.meta.env.VITE_SUPABASE_ANON_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ inventory }),
    }
  );

  if (!res.ok) throw new Error(`AI request failed (${res.status})`);
  const data = await res.json();
  if (!data || !Array.isArray(data.suggestions)) {
    throw new Error('Unexpected AI response');
  }
  return {
    suggestions: data.suggestions.map((s: CookingSuggestion) => ({
      title: String(s.title ?? 'Untitled'),
      reason: String(s.reason ?? ''),
      ingredients: Array.isArray(s.ingredients) ? s.ingredients.map(String) : [],
      instructions: Array.isArray(s.instructions) ? s.instructions.map(String) : [],
      usesExpiring: Array.isArray(s.usesExpiring) ? s.usesExpiring.map(String) : [],
    })),
    alerts: Array.isArray(data.alerts) ? data.alerts.map(String) : [],
    insights: Array.isArray(data.insights) ? data.insights.map(String) : [],
  };
}

// Local fallback used when the AI service is unreachable, so the app still
// shows meaningful alerts offline.
export function localAlerts(items: FridgeItem[]): string[] {
  const alerts: string[] = [];
  for (const i of items) {
    const st = i.expiry_date ? daysUntil(i.expiry_date) : null;
    if (st !== null && st < 0)
      alerts.push(`${i.name} expired ${-st} day${-st === 1 ? '' : 's'} ago — throw it out.`);
    else if (st !== null && st <= 2)
      alerts.push(`${i.name} expires ${st === 0 ? 'today' : `in ${st} day${st === 1 ? '' : 's'}`} — use it soon.`);
    const h = cookedHoursLeft(i);
    if (i.cooked_at && h <= 0)
      alerts.push(`${i.name} has been stored cooked for over ${SAFE_COOKED_HOURS}h — not safe to eat anymore.`);
    else if (i.cooked_at && h <= 12)
      alerts.push(`${i.name} was cooked ${Math.round((Date.now() - new Date(i.cooked_at).getTime()) / 3600000)}h ago — eat it within ${Math.round(h)}h.`);
  }
  return alerts;
}
