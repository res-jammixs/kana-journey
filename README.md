# Kana Journey

Kana Journey is a Vercel-ready Next.js study app that takes a beginner from the 46 basic hiragana to useful school, self-introduction, and everyday conversation phrases.

## What is included

- A guided path of 18 lessons across four units
- Alternating hiragana, vocabulary, and conversation lessons
- Teaching cards, multiple choice, typing, and drag-or-tap sentence building
- Mistake repetition at the end of each lesson
- XP, hearts, streaks, daily goals, completion scores, and locked lesson progression
- Flashcards with Again / Hard / Good / Easy ratings
- Multiple-choice and typed-answer practice
- Interactive 46-character hiragana chart with browser speech
- Progress and settings saved in `localStorage`
- Progress backup export and import
- Responsive desktop and mobile layouts

## Run locally

Install Node.js 20.9 or newer, then run:

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

The scripts are cross-platform and work in Windows PowerShell, Command Prompt, Git Bash, macOS, and Linux. There is no Wrangler, Vinext, Cloudflare Worker, or shell environment-variable prefix in the development command.

## Deploy to Vercel

1. Push this folder to a Git repository, or import it with the Vercel CLI.
2. Create a new Vercel project and select the repository.
3. Leave the framework preset as **Next.js**.
4. Keep the default build command (`npm run build`) and output settings.
5. Deploy. No environment variables are required.

Progress is device-local by design. To keep it across browsers or devices, use the export/import controls in Settings. A future account system could replace this with a hosted database without changing the lesson curriculum.

## Project structure

```text
app/
  KanaJourney.tsx   Interactive client app and study engine
  globals.css       Japanese-inspired responsive interface
  layout.tsx        Next.js metadata and root layout
  page.tsx          App entry page
lib/
  curriculum.ts     Hiragana, vocabulary, units, and lessons
public/
  favicon.svg
```
