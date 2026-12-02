# Project memory

## Product intent & audience

- **SmartFridge AI** — a PWA for home users to manage fridge contents from their phone.
- Core flows: view items by category, add items (manual for now), track cooked-food storage time, set reminders, receive expiry/spoilage notifications, and get AI recipe suggestions from current inventory.
- Designed to eventually receive automatic data from a live fridge sensor hub over WiFi; currently uses manual entry as a placeholder.

## Brand personality & voice

- Practical, safety-first, helpful utility app.
- Clear status communication (connection state, expiry badges, storage-time warnings).

## Visual design & UX direction

- Mobile-first PWA: installable, full-screen, offline-capable, auto-reconnect on WiFi return.
- Dark mode supported.
- Top banner for WiFi/fridge connection status.
- Home screen: category grid (9 categories) with "All Items" aggregate view; tap a category to drill into its items.
- Item cards show expiry badges ("expires soon" / "expired") and cooked-food storage countdown; unsafe state turns red.
- Forms: item-add form and reminder form as distinct components.
- AI panel: "Analyze Fridge" action → 2–4 recipe suggestions prioritizing soon-expiring items, with ingredients + step-by-step instructions, plus warnings and storage insights.
- Icons from lucide-react; Tailwind CSS for styling; `@/` path alias for imports.

## Decisions, constraints & rationale

- **Stack:** Vite + React (JSX), Tailwind, Lucide React, Supabase (database + edge functions).
- **Data persistence:** Supabase tables for fridge items and reminders; syncs across devices.
- **AI:** Supabase edge function calls an external AI service for recipe suggestions; falls back to local safety checks if the service is unreachable or API key unconfigured.
- **Categories (fixed 9):** Fruits, Veggies, Packed Items, Greens, Drinks, Chocolates, Ice Cream, Meat, Cooked Items.
- **Cooked-food safety threshold:** 48 hours from keeping time; flagged unsafe after.
- **Notifications:** expiry alerts, cooked-food spoilage alerts, due-reminder alerts.
- **No extra UI/icon packages** beyond template defaults.

## Open questions & assumptions

- **Fridge hardware hub:** not built; real WiFi fridge integration requires a hardware hub/app bridge. App is architected to receive automatic data once a hub exists.
- **AI API key:** edge function deployed but needs project-level API key configuration before live AI responses work; local fallback is active meanwhile.
- **48-hour cooked-food threshold** is an assumed default — user hasn't confirmed.
- **Reminder/notification delivery:** assumes browser PWA notification permissions are granted.
- **Item image recognition** (AI analyzing actual fridge camera contents) is not implemented; "AI analyzes products" currently means AI reasons over manually-entered item metadata.