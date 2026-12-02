const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-Client-Info, Apikey',
};

const SYSTEM_PROMPT = `You are SmartFridge AI, a cooking assistant. You receive the current
inventory of a household fridge as a text list. You return STRICT JSON only, no markdown
fences, matching this TypeScript type:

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
  stored too long. Empty array if none.
- insights: 1-3 short observations about the fridge (variety, restocking, storage tips).
- Write in simple, friendly English. Never invent items that are not in the inventory.`;

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { status: 200, headers: corsHeaders });
  }

  try {
    const { inventory } = await req.json();
    if (typeof inventory !== 'string' || inventory.length > 20000) {
      return new Response(JSON.stringify({ error: 'Invalid inventory' }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const apiKey = Deno.env.get('OPENROUTER_API_KEY');
    if (!apiKey) {
      return new Response(JSON.stringify({ error: 'AI key not configured' }), {
        status: 503,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const aiRes = await fetch('https://openrouter.ai/api/v1/chat/completions', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'google/gemini-2.0-flash-exp:free',
        messages: [
          { role: 'system', content: SYSTEM_PROMPT },
          { role: 'user', content: `Current fridge inventory:\n${inventory}\n\nAnalyze it and return the JSON now.` },
        ],
        temperature: 0.6,
        max_tokens: 2000,
      }),
    });

    if (!aiRes.ok) {
      const detail = await aiRes.text();
      console.error('AI provider error', aiRes.status, detail.slice(0, 500));
      return new Response(JSON.stringify({ error: 'AI provider failed' }), {
        status: 502,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const aiJson = await aiRes.json();
    const raw: string = aiJson?.choices?.[0]?.message?.content ?? '';
    const cleaned = raw.replace(/```json|```/g, '').trim();
    const start = cleaned.indexOf('{');
    const end = cleaned.lastIndexOf('}');
    if (start === -1 || end === -1) {
      return new Response(JSON.stringify({ error: 'AI returned no data' }), {
        status: 502,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const parsed = JSON.parse(cleaned.slice(start, end + 1));
    return new Response(JSON.stringify(parsed), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  } catch (err) {
    console.error('fridge-ai error', err);
    return new Response(JSON.stringify({ error: 'Internal error' }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
