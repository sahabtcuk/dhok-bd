# Dhok (ঢোক) — Vercel Ready Website

Static HTML / CSS / JS clone of `dhok.bd` with all images stored locally in `public/images/` and a Vercel Serverless API endpoint (`api/order.js`) for Cash-on-Delivery order submission.

## Project Structure

- `public/index.html` — Full landing page (Hero, What's Inside, Why Dhok, How to Use, Storage Guide, Interactive Checkout, Footer)
- `public/refund-policy.html` — Bengali Refund Policy page (`/refund-policy` & `/refund_returns`)
- `public/privacy-policy.html` — Bengali Privacy Policy page (`/privacy-policy`)
- `public/css/landing.css` & `public/css/checkout.css` — Stylesheets
- `public/js/landing.js` & `public/js/checkout.js` — Scroll reveal animations & interactive cart/checkout
- `public/images/` — All 17 local product, ingredient, hero, and logo assets
- `api/order.js` — Vercel Serverless Function (`POST /api/order`) with server-side price calculation, Bangladeshi phone validation, and optional webhook / Telegram notifications
- `vercel.json` — Clean URLs, image caching, and static output directory config

## Deploy to Vercel

### Option 1: Push to GitHub & Import in Vercel
1. Push this folder to a GitHub repository.
2. Go to [vercel.com/new](https://vercel.com/new) and import the repository.
3. Keep Framework Preset as **Other** (Vercel reads `vercel.json` automatically) and click **Deploy**.

### Option 2: Deploy via Vercel CLI
```bash
npx vercel --prod
```

## Receiving Orders (Optional Integrations)

In your Vercel Project Dashboard → **Settings → Environment Variables**, add either or both:

- `ORDER_WEBHOOK_URL` — Any webhook endpoint (e.g., Google Apps Script for Google Sheets, n8n, Make, Zapier). Receives the full verified JSON order payload on every order.
- `TELEGRAM_BOT_TOKEN` and `TELEGRAM_CHAT_ID` — Sends an instant formatted Bangla order notification to your Telegram chat/group.
