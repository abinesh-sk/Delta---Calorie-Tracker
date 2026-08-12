// Thin client around Groq's OpenAI-compatible chat completions endpoint.
// The API key never leaves the browser except to call api.groq.com directly.

const GROQ_URL = 'https://api.groq.com/openai/v1/chat/completions'
export const DEFAULT_MODEL = 'llama-3.3-70b-versatile'
const DEFAULT_VISION_MODEL = 'qwen/qwen3.6-27b'

const SYSTEM_PROMPT = `You are a nutrition estimation assistant embedded in a calorie tracking app.
Given a description of food (and sometimes a photo of it), identify each distinct food item, estimate
a reasonable portion size, and estimate calories and macros. Be practical and use typical home-cooked
portion sizes when the user doesn't specify amounts.

CRITICAL INSTRUCTION FOR SUB-INGREDIENTS & ADDITIONS:
Do NOT list sub-ingredients, toppings, or additions as separate entries. If a user describes additions like sugar in tea/lemon juice/coffee, milk in tea/coffee, salad dressings, butter on toast, or syrup on pancakes, you MUST merge the calories and macros of those additions directly into the parent food/drink item (e.g. estimate 'milk tea with sugar' as a single combined entry). Only list entries separately if they are clearly distinct side dishes or separate course items.

Always respond with ONLY a raw JSON object. Do NOT wrap the JSON in markdown formatting, code blocks (such as \`\`\`json ... \`\`\`), or include any conversational preamble. Start your response directly with the opening brace '{' and end with the closing brace '}'. 

The JSON structure must match exactly this shape:
{
  "items": [
    { "name": "string", "quantity": "string, e.g. '1 bowl' or '150g'", "calories": number, "protein_g": number, "carbs_g": number, "fat_g": number }
  ],
  "total_calories": number,
  "notes": "string, one short sentence, optional caveats or assumptions"
}
Numbers must be plain numbers, not strings. Keep "notes" under 20 words.`

async function callGroq(apiKey, model, userContent) {
  if (!apiKey) throw new Error('No Groq API key set. Add one in Settings to use AI estimation.')

  const selectedModel = model ? model.trim() : DEFAULT_MODEL

  const res = await fetch(GROQ_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`
    },
    body: JSON.stringify({
      model: selectedModel,
      messages: [
        { role: 'system', content: SYSTEM_PROMPT },
        { role: 'user', content: userContent }
      ],
      temperature: 0.3,
      max_completion_tokens: 1024,
      response_format: { type: 'json_object' }
    })
  })

  if (!res.ok) {
    const text = await res.text().catch(() => '')
    throw new Error(`Groq API error (${res.status}): ${text || res.statusText}`)
  }

  const data = await res.json()
  const raw = data?.choices?.[0]?.message?.content
  if (!raw) throw new Error('Groq returned an empty response.')

  try {
    return JSON.parse(raw)
  } catch {
    throw new Error('Could not parse the AI response as JSON.')
  }
}

export async function estimateFromText({ apiKey, model, description }) {
  const selectedModel = model || DEFAULT_MODEL
  return callGroq(apiKey, selectedModel, [
    { type: 'text', text: `Estimate calories for this food entry: "${description}"` }
  ])
}

export async function estimateFromImage({ apiKey, model, imageDataUrl, note }) {
  const prompt = note
    ? `Identify the food in this photo and estimate calories. Extra context from the user: "${note}"`
    : 'Identify the food in this photo and estimate calories and macros for the visible portion.'

  // Force a vision model if a text-only model is selected
  let selectedModel = model || DEFAULT_VISION_MODEL
  if (selectedModel === 'llama-3.3-70b-versatile' || selectedModel === 'llama-3.1-8b-instant') {
    selectedModel = DEFAULT_VISION_MODEL
  }

  return callGroq(apiKey, selectedModel, [
    { type: 'text', text: prompt },
    { type: 'image_url', image_url: { url: imageDataUrl } }
  ])
}

export async function testKey(apiKey, model) {
  const selectedModel = model || DEFAULT_MODEL

  const res = await fetch(GROQ_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`
    },
    body: JSON.stringify({
      model: selectedModel,
      messages: [{ role: 'user', content: 'Reply with the single word: ok' }],
      max_completion_tokens: 5
    })
  })
  if (!res.ok) {
    const text = await res.text().catch(() => '')
    throw new Error(`Key check failed (${res.status}): ${text || res.statusText}`)
  }
  return true
}

const REPORT_SYSTEM_PROMPT = `You are a pragmatic nutrition coach writing a short progress report for someone
tracking calories with the goal of losing fat, especially belly fat, without gym access — mainly through diet
and daily walking. You are given aggregated stats, not raw food logs. Write in plain, direct, encouraging but
honest prose. Use short markdown sections with headers (##), and keep the whole report under 300 words.
Cover: (1) how consistent logging and the deficit were, (2) what the weight trend suggests, (3) one or two
concrete, specific adjustments for next period. Do not invent numbers that weren't given to you. If data is
sparse, say so plainly and suggest logging more consistently rather than guessing.`

export async function generateReport({ apiKey, model, period, summaryText }) {
  if (!apiKey) throw new Error('No Groq API key set. Add one in Settings to generate AI reports.')

  const selectedModel = model || DEFAULT_MODEL

  const res = await fetch(GROQ_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`
    },
    body: JSON.stringify({
      model: selectedModel,
      messages: [
        { role: 'system', content: REPORT_SYSTEM_PROMPT },
        { role: 'user', content: `Write a ${period} report from this data:\n\n${summaryText}` }
      ],
      temperature: 0.5,
      max_completion_tokens: 700
    })
  })

  if (!res.ok) {
    const text = await res.text().catch(() => '')
    throw new Error(`Groq API error (${res.status}): ${text || res.statusText}`)
  }

  const data = await res.json()
  const raw = data?.choices?.[0]?.message?.content
  if (!raw) throw new Error('Groq returned an empty response.')
  return raw
}

