const BASE_URL = 'https://generativelanguage.googleapis.com/v1beta/models'
export const DEFAULT_MODEL = 'gemini-2.5-flash'

const SYSTEM_PROMPT = `You are a nutrition estimation assistant embedded in a calorie tracking app.
Given a description of food (and sometimes a photo of it), identify each distinct food item, estimate
a reasonable portion size, and estimate calories and macros. Be practical and use typical home-cooked
portion sizes when the user doesn't specify amounts.

CRITICAL INSTRUCTION FOR SUB-INGREDIENTS & ADDITIONS:
Do NOT list sub-ingredients, toppings, or additions as separate entries. If a user describes additions like sugar in tea/lemon juice/coffee, milk in tea/coffee, salad dressings, butter on toast, or syrup on pancakes, you MUST merge the calories and macros of those additions directly into the parent food/drink item (e.g. estimate 'milk tea with sugar' as a single combined entry). Only list entries separately if they are clearly distinct side dishes or separate course items.`

// JSON Schema mapping for structured nutrition output
const NUTRITION_SCHEMA = {
  type: "OBJECT",
  properties: {
    items: {
      type: "ARRAY",
      items: {
        type: "OBJECT",
        properties: {
          name: { type: "STRING" },
          quantity: { type: "STRING" },
          calories: { type: "NUMBER" },
          protein_g: { type: "NUMBER" },
          carbs_g: { type: "NUMBER" },
          fat_g: { type: "NUMBER" }
        },
        required: ["name", "quantity", "calories", "protein_g", "carbs_g", "fat_g"]
      }
    },
    total_calories: { type: "NUMBER" },
    notes: { type: "STRING" }
  },
  required: ["items", "total_calories", "notes"]
}

async function callGemini(apiKey, model, payload) {
  if (!apiKey) throw new Error('No Gemini API key set. Add one in Settings to use AI estimation.')
  let selectedModel = model ? model.trim() : DEFAULT_MODEL
  if (selectedModel === 'gemini-2.5-pro' || selectedModel === 'gemini-1.5-flash') {
    selectedModel = 'gemini-2.5-flash'
  }
  const url = `${BASE_URL}/${selectedModel}:generateContent?key=${apiKey}`

  const res = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json'
    },
    body: JSON.stringify(payload)
  })

  if (!res.ok) {
    const text = await res.text().catch(() => '')
    let detail = ''
    try {
      const parsed = JSON.parse(text)
      detail = parsed.error?.message || text
    } catch {
      detail = text || res.statusText
    }
    throw new Error(`Gemini API error (${res.status}): ${detail}`)
  }

  const data = await res.json()
  const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text
  if (!rawText) throw new Error('Gemini returned an empty response.')

  return rawText
}

export async function estimateFromText({ apiKey, model, description }) {
  const selectedModel = model || DEFAULT_MODEL
  const payload = {
    systemInstruction: {
      parts: [{ text: SYSTEM_PROMPT }]
    },
    contents: [{
      parts: [{ text: `Estimate calories for this food entry: "${description}"` }]
    }],
    generationConfig: {
      responseMimeType: 'application/json',
      responseSchema: NUTRITION_SCHEMA,
      temperature: 0.3
    }
  }

  const rawText = await callGemini(apiKey, selectedModel, payload)
  try {
    return JSON.parse(rawText)
  } catch {
    throw new Error('Failed to parse Gemini output as structured JSON.')
  }
}

export async function estimateFromImage({ apiKey, model, imageDataUrl, note }) {
  const selectedModel = model || DEFAULT_MODEL
  
  // Extract base64 and mime type from data URL
  const matches = imageDataUrl.match(/^data:(image\/[a-zA-Z+.-]+);base64,(.+)$/)
  if (!matches) throw new Error('Invalid image format.')
  const mimeType = matches[1]
  const base64Data = matches[2]

  const prompt = note
    ? `Identify the food in this photo and estimate calories. Extra context from the user: "${note}"`
    : 'Identify the food in this photo and estimate calories and macros for the visible portion.'

  const payload = {
    systemInstruction: {
      parts: [{ text: SYSTEM_PROMPT }]
    },
    contents: [{
      parts: [
        { text: prompt },
        {
          inlineData: {
            mimeType: mimeType,
            data: base64Data
          }
        }
      ]
    }],
    generationConfig: {
      responseMimeType: 'application/json',
      responseSchema: NUTRITION_SCHEMA,
      temperature: 0.3
    }
  }

  const rawText = await callGemini(apiKey, selectedModel, payload)
  try {
    return JSON.parse(rawText)
  } catch {
    throw new Error('Failed to parse Gemini output as structured JSON.')
  }
}

export async function testKey(apiKey, model) {
  const selectedModel = model || DEFAULT_MODEL
  const payload = {
    contents: [{
      parts: [{ text: 'ok' }]
    }],
    generationConfig: {
      maxOutputTokens: 5
    }
  }
  try {
    const rawText = await callGemini(apiKey, selectedModel, payload)
    return !!rawText
  } catch (err) {
    if (err.message.includes('404') || err.message.toLowerCase().includes('not found')) {
      try {
        const listRes = await fetch(`https://generativelanguage.googleapis.com/v1beta/models?key=${apiKey}`)
        if (listRes.ok) {
          const listData = await listRes.json()
          const modelNames = listData.models
            ? listData.models
                .filter((m) => m.supportedGenerationMethods?.includes('generateContent'))
                .map((m) => m.name.replace('models/', ''))
                .join(', ')
            : ''
          if (modelNames) {
            throw new Error(`Model '${selectedModel}' not found. Your Gemini key has access to these models: ${modelNames}`)
          }
        }
      } catch (listErr) {
        throw new Error(`${err.message} (Could not list models: ${listErr.message})`)
      }
    }
    throw err
  }
}

const REPORT_SYSTEM_PROMPT = `You are a pragmatic nutrition coach writing a short progress report for someone
tracking calories with the goal of losing fat, especially belly fat, without gym access — mainly through diet
and daily walking. You are given aggregated stats, not raw food logs. Write in plain, direct, encouraging but
honest prose. Use short markdown sections with headers (##), and keep the whole report under 300 words.
Cover: (1) how consistent logging and the deficit were, (2) what the weight trend suggests, (3) one or two
concrete, specific adjustments for next period. Do not invent numbers that weren't given to you. If data is
sparse, say so plainly and suggest logging more consistently rather than guessing.`

export async function generateReport({ apiKey, model, period, summaryText }) {
  const selectedModel = model || DEFAULT_MODEL
  const payload = {
    systemInstruction: {
      parts: [{ text: REPORT_SYSTEM_PROMPT }]
    },
    contents: [{
      parts: [{ text: `Write a ${period} report from this data:\n\n${summaryText}` }]
    }],
    generationConfig: {
      temperature: 0.5,
      maxOutputTokens: 700
    }
  }

  return await callGemini(apiKey, selectedModel, payload)
}
