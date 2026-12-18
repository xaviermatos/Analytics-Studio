# Analytics Studio

**Try it live:** https://ai.studio/apps/4fb824e0-4b79-4f38-b090-5b82c74ee4a0?fullscreenApplet=true

## Overview

Analytics Studio is a full-stack interactive business intelligence and visual analytics web application built for exploring sales, retail, and transactional datasets. Open the live app above to explore a built-in sample dataset immediately or upload your own spreadsheets for interactive charts, global cross-filtering, AI-powered trend summaries, and optional Google Cloud workspace syncing.

## Features

- **Multi-View Executive Dashboard:** Explore *Overview*, *Velocity & Trends*, *Products & Share*, and *Payment Channels* with live KPI cards for Gross Revenue, Units Sold, Total Orders, Average Order Value, Top Revenue SKU, and Top Payment Method.
- **Interactive Visualizations & Slicers:** Analyze daily revenue velocity and moving averages, product rankings, payment method distributions, weekday rhythm & calendar heatmaps, basket affinity, and category × payment cross-tabulations—clicking charts dynamically filters the entire dashboard.
- **Flexible Spreadsheet Uploads:** Supports `.xlsx`, `.xls`, `.csv`, `.tsv`, `.txt`, and `.json` files with automatic column detection, downloadable CSV templates, and formula-safe exports.
- **Gemini AI Trend Explainer (BYOK Supported):** Generates plain-language executive takeaways, top performers, and growth suggestions on the active filtered dataset, with support for entering your own Gemini API key and choosing models.
- **Local Saving, Google Sign-In & Cloud Sync:** Save sessions locally in the browser without an account, optionally sign in with Google to store private workspaces in Cloud Firestore, and transfer guest local saves to the cloud in one click.
- **Responsive Design:** Includes daylight/dark themes and adapts smoothly across desktop, tablet, mobile, and foldable displays.

## Security & Public Sharing Architecture

- **Server-Side Secret Protection:** API secrets stay strictly on the Node.js/Express backend and are never exposed to client code or browser bundles.
- **Multi-Layer Quota & Rate Limiting:** Protects public free AI usage (3 runs per 7 days per visitor) using trusted IP tracking and HMAC-SHA256-signed `HttpOnly` cookies, backed by a daily circuit breaker, automatic quota refunds on upstream failures, an IP burst rate limiter, and a free-tier model lock.
- **Hardened Upload & Prompt Handling:** Enforces file size, extension, MIME, and magic-byte validation, OOXML zip-bomb and macro checks, row/column/cell limits, prompt-injection delimiters, and CSV formula neutralization.
- **Zero-Trust Cloud Firestore Rules:** Enforces default-deny access, verified owner-only workspace isolation (`email_verified == true`), strict field allowlists, document size caps, and server-clock timestamps.

## Tech Stack

- **Frontend:** React 19, TypeScript, Tailwind CSS, Lucide Icons, Motion
- **Backend:** Node.js, Express, SheetJS (`xlsx`)
- **AI:** Google GenAI SDK (Gemini)
- **Authentication & Database:** Firebase Auth & Cloud Firestore
- **Build Tooling:** Vite

## Author

**Xavier Matos**
