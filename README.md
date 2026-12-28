# MacroBlocks

An equity value-chain, mutual fund look-through, and live macro shock simulation dashboard built with React, Tailwind CSS, Express, `@google/genai`, and Cloud Firestore.

Every stock's movement is roughly **50% Sector**, **25% Macro Environment**, and **25% Idiosyncratic Stock Quality**. MacroBlocks unpacks direct stocks and mutual funds into normalized 100% look-through equity exposure, maps each company's 4-stage value chain and 6 macro betas, and flags any sector or macro factor where more than 35% of portfolio weight suffers simultaneously.

## Features

- **Portfolio Upload & Mutual Fund Look-Through**: Upload or paste Broker/MF CSVs (`Ticker or Scheme Name, Type, Market Value or Weight %`). Mutual fund rows are resolved via server-side Gemini with Google Search grounding and normalized with direct holdings to sum to `100.0%`.
- **Mutual Fund Overlap Audit**: Proves how `Direct % + Indirect % (per fund)` combines for every underlying company, with clickable source links.
- **Order-Block Vulnerability Map**: Squarified nested treemap sized by look-through weight (outer blocks = Sectors, inner blocks = Companies), color-coded by either forward 6–12 month concall outlook or live stress-test impact.
- **Deep Value-Chain Inspector**: Displays the 50/25/25 variance attribution bar, 4-stage value chain (Upstream, Operations, Downstream, Regulatory/FX), 6 signed macro betas (`-1.0` to `+1.0`), 3 causal `IF → THEN` margin triggers, clickable filing/news sources, and in-memory **Annual Report PDF** extraction.
- **Live Macro Shock Simulator & Portfolio Balancer**: Preset stress scenarios plus 6 custom sliders that re-color the map live, detect >35% simultaneous sector/macro concentration flags, suggest counter-weight profiles, and preview balanced weights.

## Tech Stack

- **Frontend**: React 19, Vite, Tailwind CSS v4, Lucide Icons, TypeScript
- **Backend**: Express (`server.ts`) keeping `@google/genai` strictly server-side
- **File Handling**: In-memory `multer` uploads (no raw PDFs or CSVs stored on disk or cloud storage)
- **Persistence**: Firebase Web SDK (Auth with Google Sign-In + Cloud Firestore cache for `companies` and `portfolios`)

## Local Development

1. Install dependencies:
   ```bash
   npm install
   ```

2. Copy `.env.example` to `.env` and add your server-side Gemini API key:
   ```bash
   cp .env.example .env
   ```
   ```env
   GEMINI_API_KEY="your_gemini_api_key"
   APP_URL="http://localhost:3000"
   ```

3. Provide your Firebase web config in `firebase-applet-config.json` (with `projectId`, `appId`, `apiKey`, `authDomain`, and `firestoreDatabaseId`) and deploy `firestore.rules` to your Firebase project if using your own database.

4. Start the full-stack dev server:
   ```bash
   npm run dev
   ```
   The app runs on `http://localhost:3000`.

## Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Starts Express + Vite dev server via `tsx server.ts` |
| `npm run build` | Builds the frontend bundle into `dist/` |
| `npm run lint` | Runs TypeScript type checking (`tsc --noEmit`) |
| `npx eslint firestore.rules` | Validates Firestore security rules |

## Security Notes

- `GEMINI_API_KEY` is read exclusively in `server.ts` and never exposed to the browser bundle.
- Uploaded CSV and Annual Report PDF files are processed strictly in memory and discarded after parsing.
- Firestore rules (`firestore.rules`) default-deny all paths, require verified auth for writes, and restrict `portfolios` reads/writes to their `ownerId`. Review and tailor the rules before broad public deployment.
