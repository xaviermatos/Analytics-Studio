<div align="center">

# Analytics Studio

### Interactive Business Intelligence, Spreadsheet Analytics & AI Trend Insights

<p>
  <a href="https://ai.studio/apps/4fb824e0-4b79-4f38-b090-5b82c74ee4a0?fullscreenApplet=true">
    <img src="https://img.shields.io/badge/Launch_Live_App-2563EB?style=for-the-badge&logo=googlechrome&logoColor=white" alt="Launch Live App" />
  </a>
</p>

<p>
  <img src="https://img.shields.io/badge/React_19-20232A?style=flat-square&logo=react&logoColor=61DAFB" alt="React 19" />
  <img src="https://img.shields.io/badge/TypeScript-3178C6?style=flat-square&logo=typescript&logoColor=white" alt="TypeScript" />
  <img src="https://img.shields.io/badge/Tailwind_CSS-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white" alt="Tailwind CSS" />
  <img src="https://img.shields.io/badge/Node.js-339933?style=flat-square&logo=nodedotjs&logoColor=white" alt="Node.js" />
  <img src="https://img.shields.io/badge/Express-000000?style=flat-square&logo=express&logoColor=white" alt="Express" />
  <img src="https://img.shields.io/badge/Gemini_AI-4285F4?style=flat-square&logo=googlegemini&logoColor=white" alt="Gemini AI" />
  <img src="https://img.shields.io/badge/Firebase-FFCA28?style=flat-square&logo=firebase&logoColor=black" alt="Firebase" />
</p>

*Turn raw spreadsheets into interactive dashboards, cross-filtered charts, and plain-language AI insights in seconds.*

**[Open Analytics Studio Online →](https://ai.studio/apps/4fb824e0-4b79-4f38-b090-5b82c74ee4a0?fullscreenApplet=true)**

</div>

---

## Overview

Spreadsheets hold valuable business signals, but turning raw order exports into clear answers usually means wrestling with pivot tables, broken formulas, or heavy BI tools. **Analytics Studio** simplifies that workflow into a fast, browser-based workspace where anyone can upload a spreadsheet—or explore a built-in retail dataset—and immediately see revenue velocity, top products, customer basket patterns, and payment channel trends.

Beyond interactive visualizations, the app pairs client-side cross-filtering with an AI Trend Explainer powered by Gemini and optional Google Cloud workspace syncing. Everything is built with production-grade public-sharing safeguards so visitors can test every feature freely without exposing API credentials or compromising user data.

---

## Try It Online

**Live App:** [https://ai.studio/apps/4fb824e0-4b79-4f38-b090-5b82c74ee4a0?fullscreenApplet=true](https://ai.studio/apps/4fb824e0-4b79-4f38-b090-5b82c74ee4a0?fullscreenApplet=true)

- **Instant Demo Mode:** Click **Load Sample Dataset** on the welcome screen to explore a built-in 116-record retail orders dataset right away—no sign-in required.
- **Upload Your Own Data:** Drop in `.xlsx`, `.xls`, `.csv`, `.tsv`, `.txt`, or `.json` files (or download the included CSV template) for automatic column detection and instant charts.
- **Free AI Insights + Optional BYOK:** Visitors receive **3 free AI trend analyses every 7 days** automatically. Want unlimited runs or higher-tier models? Enter your own free Gemini API key directly in the AI Insights panel.
- **Guest Saving & Optional Cloud Sync:** Save snapshots locally in your browser as a guest, or sign in with Google to store workspaces privately in Cloud Firestore and transfer local saves to your account in one click.

---

## Key Features

### Interactive Dashboards & Visual Analytics
- **Four Focused Views:** Switch seamlessly between *Overview*, *Velocity & Trends*, *Products & Share*, and *Payment Channels*.
- **Live Executive KPI Strip:** Dynamically tracks Gross Revenue, Units Sold, Total Orders, Average Order Value, Top Revenue SKU, and Top Payment Method as filters change.
- **Cross-Filtered Charts & Heatmaps:** Click directly on daily revenue trajectories (with moving averages), product rankings, payment channel splits, weekday rhythm bars, calendar heatmaps, basket affinity breakdowns, and category × payment cross-tabulation tables to slice the entire dashboard.
- **Global Slicers:** Filter by search keyword, product, category, payment channel, date range, price range, and day of week with one-click reset.

### Spreadsheet Upload & Smart Parsing
- **Multi-Format Support:** Upload Excel workbooks (`.xlsx`, `.xls`) as well as `.csv`, `.tsv`, `.txt`, and `.json` datasets up to 5 MB.
- **Automatic Column Mapping:** Intelligently detects order IDs, product names, prices, dates, payment channels, and categories while providing a downloadable CSV template and step-by-step usage guide.

### Gemini AI Trend Explainer
- **Plain-Language Insights:** Summarizes the active filtered dataset into three clear sections—*What This Data Shows*, *Top Selling Winners*, and *Easy Tips to Grow*—with support for custom focus questions.
- **Bring Your Own Key (BYOK):** Validate a personal Gemini API key on demand and choose between available Gemini models without affecting the shared free allowance.

### Workspaces, Sync & Responsive UX
- **Local & Cloud Persistence:** Save active datasets, filter states, and the latest AI insight locally in the browser or privately in Google Cloud Firestore.
- **Local-to-Cloud Transfer:** Guests who save sessions locally and later sign in with Google can migrate individual or all local workspaces into their Cloud account in one click.
- **Adaptive Interface:** Features daylight/dark themes and responsive layouts—including a slide-over navigation drawer—for desktops, tablets, phones, and foldable devices.

---

## Security & Public Sharing Architecture

| Safeguard | How It Works |
| --- | --- |
| **Server-Side API Key Isolation** | The server's Gemini API key is kept strictly on the Express backend and never appears in client code or built browser bundles. Key-validation requests require a user-supplied key and never probe the server key. |
| **Multi-Layer Free Quota & Circuit Breaker** | Free public AI usage is enforced on the server at 3 uses per 7 days per visitor using both trusted client IP tracking and an HMAC-SHA256-signed `HttpOnly` cookie, backed by a 150-request global daily circuit breaker and automatic refunds if an upstream call fails. |
| **Rate Limiting & Free-Tier Model Lock** | All API routes enforce an IP burst rate limiter (15 requests per 10 minutes), and server-key AI runs are locked to a fast, lightweight model until a valid personal BYOK key is supplied. |
| **Hardened Upload & Prompt Handling** | Uploaded spreadsheets are checked for allowed extensions, MIME types, binary magic bytes, zip-bomb compression anomalies, embedded macros, and row/column/cell limits. Untrusted spreadsheet values are isolated in structured prompt delimiters, and exported CSV cells neutralize formula injection. |
| **Zero-Trust Cloud Firestore Rules** | Database rules enforce a default-deny catch-all, verified owner-only isolation (`email_verified == true`) for saved workspaces, strict field allowlists, row/size limits, server-clock timestamps, and salted SHA-256 verification for private admin telemetry. |
| **Clean Public Repository Hygiene** | No personal emails or private credentials are stored in tracked source files or client builds, safe HTTP security headers are applied across responses, and error messages never expose stack traces. |

---

## Tech Stack

| Layer | Technologies |
| --- | --- |
| **Frontend** | React 19, TypeScript, Tailwind CSS, Motion, Lucide Icons |
| **Backend** | Node.js, Express, SheetJS (`xlsx`) |
| **AI** | Google GenAI SDK (Gemini) |
| **Authentication & Database** | Firebase Authentication (Google Sign-In), Cloud Firestore |
| **Build & Tooling** | Vite, TypeScript |

---

## Author

**Xavier Matos**
