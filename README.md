# Kaji.ai — AI-Powered Nepal VAT Compliance Platform

Kaji.ai automates Nepal's VAT bookkeeping and tax filing workflow end-to-end. Upload a photo of a receipt, and the system extracts, validates, and organizes the data into IRD-compliant registers and returns — then optionally auto-fills the government portal for you.

---

## What It Does

### 1. AI Receipt Extraction (Single-Call Multimodal → Structured Data)

Snap or upload a photo of any Nepali purchase or sales invoice. Kaji.ai runs a **single multimodal Gemini call** (default: `gemini-3.8-flash`, selectable across Free & Pro models) using `systemInstruction` and `parts` (`inlineData` image + context):

- Transcribes visible text (including Devanagari with English transliteration) into `raw_text`, maps it into a strict JSON schema (party name, PAN, line items, VAT breakdown, BS/AD dates), and audits the invoice against Nepal tax compliance rules in one round-trip.
- Separates trusted tax rules (`systemInstruction`) from untrusted receipt image data and enforces `responseMimeType: "application/json"`.
- Supports **BYOK (Bring Your Own Key)** via browser `localStorage` (`x-gemini-api-key` and `x-gemini-model` headers) with a Free/Pro model dropdown, key-access probe, and structured Gemini error handling (`503`, `429`, `403`, `400`, `404`, `504`).
- Streams uploaded images from `multer.memoryStorage()` to **Cloudinary** (with local `/uploads` fallback in dev) so receipt previews persist across cloud restarts.

The system differentiates between the user's own business and the counterparty, correctly identifying buyer vs. seller based on whether the document is a sale or purchase.

### 2. PAN Validation

Extracted PANs are format-validated (exactly 9 digits) and checked against a known-suspended list. This catches obviously invalid or flagged PANs at the point of entry.

### 3. Annex Register Generation (Annex 10 & Annex 13)

Saved receipts are automatically organized into:

- **Annex 10 (अनुसूची १०)** — Sales Register with party name, PAN, invoice number, BS date, taxable/exempt/export amounts, and VAT.
- **Annex 13 (अनुसूची १३)** — Purchase Register with the same structure.

Both can be **exported to IRD-formatted Excel (.xlsx)** files with bilingual headers (English/Nepali), proper number formatting, and styled totals rows.

### 4. VAT Summary & Monthly Breakdown

A real-time VAT dashboard computes:

- **Output VAT** (from sales) vs. **Input VAT** (from purchases)
- **Net VAT Payable / Refundable** with status labels in NPR
- **Monthly breakdown** across all 12 Nepali months (Baishakh–Chaitra) for a given fiscal year, powering charts and trend views.

### 5. D2 VAT Return Calculation

The system calculates the **D2 monthly VAT return** per the Nepali fiscal calendar:

- Aggregates sales and purchase totals with output/input VAT
- Automatically carries forward credit from the previous month's D2
- Supports **automated cron-based monthly calculation** across all users
- D2 records can be exported to audit-ready Excel with bilingual column headers

### 6. IRD Portal Automation (Playwright)

The flagship feature: Kaji.ai can **auto-fill the IRD VAT return form** using browser automation.

- Launches a visible Chromium browser (non-headless) so users can watch the automation happen
- Uses a **React Automation Bridge** (`window.__setIRDValue`) to directly set form state — no fragile DOM scraping
- Fills sales (taxable/export/exempt), purchases, VAT amounts, and carry-forward credit
- Pauses for user review at each phase before proceeding
- Automatically generates and uploads the audit details Excel
- Takes a success screenshot and marks the D2 as submitted

### 7. Dummy IRD Government Portal

A bundled **mock IRD portal** (TanStack Start + React + Tailwind) replicates the real government filing interface for development, demos, and testing — without touching the live IRD site.

---

## Actual Use Cases

- **Bilingual Bookkeeping for Nepali SMEs:** Convert messy paper purchase/sales bills (Devanagari + English, Bikram Sambat dates) into searchable digital records without manual data entry.
- **Pre-Filing Compliance Auditing:** Catch missing `"Tax Invoice"` labels, invalid/non-9-digit PANs, or suspended PANs at upload time before they corrupt monthly registers.
- **One-Click IRD Annex & D2 Prep:** Export bilingual Annex 10 (Sales) and Annex 13 (Purchases) `.xlsx` registers and compute monthly D2 VAT returns with automatic input-tax credit carry-forward.

---

## Tech Stack

| Layer           | Technology                                                       |
| --------------- | ---------------------------------------------------------------- |
| **Frontend**    | React 19, Vite, TypeScript, React Router, TanStack Query, Lucide |
| **Backend**     | Node.js, Express 5, Mongoose (MongoDB)                           |
| **AI / OCR**    | Google Gemini (`gemini-3.8-flash` default, selectable Free/Pro) |
| **Storage**     | Multer (`memoryStorage`) + Cloudinary (local `/uploads` fallback) |
| **Automation**  | Playwright (Chromium)                                            |
| **Data Export** | ExcelJS (.xlsx with IRD formatting)                              |
| **Auth**        | JWT (bcryptjs)                                                   |
| **Mock Portal** | TanStack Start, Radix UI, shadcn/ui, Recharts, Tailwind CSS 4   |

---

## Project Structure

```
Fintech/
├── backend/                  # Express API server
│   ├── server.js             # Entry point (routes, middleware, MongoDB)
│   ├── models/               # Mongoose schemas (User, Receipt, D2)
│   ├── routes/               # API routes
│   │   ├── receipts.js       #   Upload, OCR, CRUD for receipts
│   │   ├── annex.js          #   Annex 10/13 generation & Excel export
│   │   ├── vat.js            #   VAT summary & monthly breakdown
│   │   ├── d2.js             #   D2 return calculation, export, cron
│   │   ├── automation.js     #   IRD portal auto-fill via Playwright
│   │   └── users.js          #   Auth (register, login, profile)
│   ├── services/
│   │   ├── geminiService.js  #   Single-call Gemini multimodal pipeline + BYOK/key rotation
│   │   └── panValidator.js   #   PAN format & suspended-list check
│   ├── middleware/            # JWT auth middleware
│   ├── utils/                 # BS/AD date conversion utilities
│   └── data/                  # Tax invoice audit rules (JSON)
│
├── frontend/                 # React SPA (Vite + TypeScript)
│   └── src/
│       ├── pages/            # Dashboard, Upload, Annex, TaxReturn, IRD, etc.
│       ├── components/       # Layout, shared UI components
│       ├── context/          # Auth context (JWT + user state)
│       ├── api/              # Axios API client
│       └── types/            # TypeScript type definitions
│
├── dummy-govnt-site/         # Mock IRD portal (TanStack Start)
│
└── ocr/                      # Test receipt images for development
```

---

## Getting Started

### Prerequisites

- **Node.js** ≥ 18
- **MongoDB** (local or Atlas)
- **Gemini API Key** — get one from [Google AI Studio](https://aistudio.google.com/apikey)

### Backend

```bash
cd backend
cp .env.example .env        # Add MONGODB_URI, GEMINI_API_KEY, JWT_SECRET
npm install
npm run dev                  # Starts on http://localhost:5000
```

### Frontend

```bash
cd frontend
npm install
npm run dev                  # Starts on http://localhost:5173
```

### Mock IRD Portal (optional)

```bash
cd dummy-govnt-site
bun install                  # or npm install
bun run dev                  # Starts the mock government portal
```

---

## Environment Variables

| Variable          | Description                                     |
| ----------------- | ----------------------------------------------- |
| `MONGODB_URI`     | MongoDB connection string                       |
| `GEMINI_API_KEY`  | Google Gemini API key (optional if visitors use BYOK) |
| `GEMINI_API_KEYS` | Comma-separated Gemini keys (for rate-limit rotation) |
| `GEMINI_MODEL`    | Override Gemini model ID (default: `gemini-3.8-flash`) |
| `JWT_SECRET`      | Secret for signing JWT tokens                   |
| `FRONTEND_URL`    | Allowed frontend origin(s) & Playwright target URL (default: `http://localhost:5173`) |
| `PLAYWRIGHT_HEADLESS` | Set `true` to run Playwright Chromium headless |
| `DISABLE_BROWSER_AUTOMATION` | Set `true` on 512 MB cloud hosts to disable live Chromium runs cleanly |
| `CRON_SECRET`     | Secret header for automated D2 cron endpoint    |
| `CLOUDINARY_CLOUD_NAME` | *(Optional)* Cloudinary cloud name for persistent receipt images |
| `CLOUDINARY_API_KEY` | *(Optional)* Cloudinary API key |
| `CLOUDINARY_API_SECRET` | *(Optional)* Cloudinary API secret |
| `VITE_API_URL`    | *(Frontend)* Backend API base URL for production builds |

---

## Key API Endpoints

| Method | Endpoint                       | Description                              |
| ------ | ------------------------------ | ---------------------------------------- |
| POST   | `/api/receipts/upload`         | Upload receipt image → AI extraction     |
| POST   | `/api/receipts`                | Save reviewed receipt                    |
| GET    | `/api/annex/sales`             | Annex 10 (Sales Register)                |
| GET    | `/api/annex/purchases`         | Annex 13 (Purchase Register)             |
| GET    | `/api/annex/export/:type`      | Download Annex as Excel                  |
| GET    | `/api/vat/summary`             | VAT liability summary                    |
| GET    | `/api/vat/monthly-breakdown`   | Monthly VAT breakdown for charts         |
| POST   | `/api/d2/calculate`            | Calculate D2 return for a month          |
| GET    | `/api/d2/:id/export`           | Export D2 audit details to Excel         |
| POST   | `/api/automation/ird`          | Auto-fill IRD portal via Playwright      |

---

## How the Pipeline Fits Together

```
  photo of invoice
        |
        v
  POST /api/receipts/upload
        |
        +--> Single Gemini call (systemInstruction + image parts, default gemini-3.8-flash)
        |    returns raw_text + strict JSON schema + VAT rule audit
        |    (party, PAN, line items, VAT split, BS/AD dates)
        v
  user review  --(save)-->  POST /api/receipts
        |
        +--> Annex 10 (sales) / Annex 13 (purchases)  -->  .xlsx export
        +--> VAT summary  -->  output vs input VAT, net payable in NPR
        +--> D2 monthly return  -->  carry-forward credit from last month
                                      |
                                      v
                          Playwright auto-fill of the IRD form
                          (window.__setIRDValue bridge, not DOM scraping)
```

Using a single multimodal call with `systemInstruction` separating the Nepal tax audit rules from the untrusted image `parts` (and returning `raw_text` alongside the structured JSON) halves latency and BYOK token usage while preserving the raw transcript for auditing.

## Status, Limitations & Live Deployment Caveats

This is a hackathon MVP (2nd place, KMC Verse) adapted for a live cloud demo. What works live vs. what trips people up in production/hosted environments:

- **Playwright IRD automation does not run on the hosted cloud server:** `POST /api/automation/ird` launches a visible Chromium window (`headless: false`) to fill `dummy-govnt-site/`. Cloud free tiers (e.g. Render 512 MB RAM) have no desktop display and insufficient RAM for Chromium, so `DISABLE_BROWSER_AUTOMATION=true` disables it cleanly (`HTTP 503`) in cloud demo mode. Run the project locally (or watch the demo video) to see the live browser auto-fill.
- **BYOK Gemini key & model limits:** Visitors supply their own Google AI Studio key in `localStorage`. Selecting a Paid/Pro model (`gemini-4-neon`, `gemini-4-carbon`, `gemini-4-argon`) with a Free-tier key returns `403`/`429`; high-traffic `503` errors on a model require retrying or switching to another Free Tier model (e.g. `gemini-3.8-flash` or `gemini-4-hydrogen`).
- **Ephemeral cloud disk vs. Cloudinary:** Without `CLOUDINARY_*` env vars, uploaded receipt images are saved to local `/uploads` and wiped whenever Render sleeps or redeploys (all parsed data stays in MongoDB Atlas).
- **Render Free cold starts:** After 15 minutes of inactivity, the first API request takes ~30–50 seconds while the container wakes up.
- **Mocked government portal:** `dummy-govnt-site/` replicates the IRD filing interface so automation can be demoed safely without touching the live IRD site.
- **Not present:** Multi-tenant isolation beyond the user field on receipts, audit logging, and an automated test suite. Filing a tax return is a high-consequence action, so none of this should be trusted in production as-is.

## What I Would Build Next

1. **Golden-file OCR tests.** A fixture set of receipts with known-correct JSON, asserted on every prompt change. The prompt is the product here, and right now nothing catches a regression in it.
2. **Confidence per field, not per receipt.** Low-confidence PANs and amounts should be blocked from export until a human confirms them, rather than trusting one aggregate "parsed successfully".
3. **A real idempotency key on filing.** Re-running the automation for a month that is already marked submitted must be impossible by construction.
4. **Durable extraction queue.** A job queue with progress polling would survive a dropped connection mid-upload on slow mobile networks.

## License

ISC
