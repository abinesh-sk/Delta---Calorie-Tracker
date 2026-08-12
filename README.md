# BurnLog — Calorie & Deficit Tracker

A dark-themed calorie deficit tracker: enter your stats once, get your BMI, BMR and maintenance
calories, set a deficit target, and log food daily (manually, or with AI help from a photo/description
via Groq). Everything is stored locally in your browser — no backend, no signup.

## Features

- **Profile setup** — weight, height, DOB, gender, lifestyle → auto-calculates BMI, BMR (Mifflin-St
  Jeor), TDEE/maintenance calories, and a daily calorie target based on your chosen deficit.
- **Today tab** — a burn gauge showing calories consumed vs. your target, today's macro breakdown, your
  current deficit streak (🔥 consecutive days you stayed at or under target), and everything logged so
  far today.
- **Log tab** — three ways to log a meal:
  - Manual entry (name, quantity, calories, with optional protein/carbs/fat)
  - Describe what you ate in plain text → AI breaks it into items with per-item calories and macros,
    plus a meal total (needs a Groq key)
  - Upload/take a photo of your food → same per-item + meal-total breakdown, from the photo (needs a
    Groq key)
  - After every entry you get an instant "X kcal added — Y kcal left today" confirmation.
- **Progress tab** — log your weight any time you check it, see a weight trend line chart, and a 14-day
  bar chart of daily calories vs. your target line.
- **Report tab** — generates a weekly or monthly AI-written report (via Groq) analyzing your logging
  consistency, average intake vs. target, macro averages, and weight change, with a couple of concrete
  suggestions. Stat cards show the underlying numbers even without a Groq key.
- **Settings** — edit your profile anytime, add/test your Groq API key, reset all data.
- **Installable PWA** — add it to your phone's home screen like a native app.

## Tech stack

Vite + React + Tailwind CSS + Recharts. No backend — all data lives in `localStorage` in your browser.
AI estimation calls Groq's API directly from the browser using your own key (also stored locally).

## Run locally

```bash
npm install
npm run dev
```

Open the printed local URL.

## Deploy to Vercel

1. Push this folder to a GitHub repo (or drag-and-drop deploy on vercel.com).
2. On [vercel.com](https://vercel.com), "Add New Project" → import the repo.
3. Framework preset: **Vite**. Build command `npm run build`, output directory `dist` (Vercel usually
   detects these automatically).
4. Deploy. No environment variables needed — the Groq key is entered per-user in the app's Settings tab
   and stored in their own browser, not on the server.

## Get a Groq API key (optional, for AI food estimation)

1. Go to [console.groq.com/keys](https://console.groq.com/keys) and sign up (free tier available).
2. Create a key, paste it into BurnLog's **Settings → Groq API key**, and tap **Test key**.
3. The default model is set in Settings and can be changed any time — Groq updates their model lineup
   fairly often, so if estimation stops working, check [console.groq.com/docs/models](https://console.groq.com/docs/models)
   for the current vision-capable model name and update it there.

Without a key, manual logging still works fully — you just type in calories yourself.

## Install on your phone (after deploying)

1. Open your deployed Vercel URL in Chrome on your phone.
2. Tap the **⋮** menu → **Add to Home screen** (Android) or Safari's **Share → Add to Home Screen** (iOS).
3. It opens full-screen like a native app, and works offline for anything already loaded (AI estimation
   still needs internet, since it calls Groq).

## Data & privacy

- Profile, food log, and weight history are stored only in `localStorage` on your device — never sent
  anywhere except the calorie estimate request, which goes straight from your browser to Groq's API.
- Clearing your browser's site data will erase everything. There's no cloud sync in this version — if you
  want to back up your data, that's a good next feature to add.

## Notes on the calculations

- **BMI** = weight(kg) / height(m)².
- **BMR** uses the Mifflin-St Jeor equation, generally considered more accurate than the older
  Harris-Benedict formula.
- **TDEE** (maintenance) = BMR × activity multiplier (1.2 sedentary → 1.725 very active).
- **Daily target** = TDEE − your chosen deficit (200–700 kcal), floored at 1200 kcal/day as a safety
  minimum.

This is a self-tracking tool, not medical advice — if you have any underlying health conditions, check
with a doctor before making significant changes to diet.
