# QuickTemp Mail (GrabMail Edition)

A responsive temporary-email website using the **GrabMail** free keyless API through a same-origin Cloudflare Worker proxy.

## Files

- `worker.js` — Cloudflare Worker; serves `/sitemap.xml` and `/robots.txt`, forwards `/api/grabmail/*` requests to `https://grabmail.io/api/v1/*`, and serves the site assets.
- `wrangler.toml` — Cloudflare Worker, Static Assets, `run_worker_first`, and Observability Logs configuration.
- `index.html` — page structure, including the live OTP banner and modal OTP box.
- `styles.css` — responsive styling.
- `app.js` — instant temporary inbox generation, polling every 8 seconds, automatic OTP detection, and copy controls.
- `config.js` — public site settings and GrabMail public domains (`grabmail.io`, `mixozia.com`, `linqmail.com`).
- `ads.js` — Monetag ad integration hook.
- `sw.js` — Monetag service worker file.
- `sitemap.xml` & `robots.txt` — static backup copies (note: `worker.js` dynamically serves these using `url.origin`).
- `FIXES.md` and `MONETAG_SETUP.md` — project notes.

## Deploy with Cloudflare

Upload all files to the root of your GitHub repository. Cloudflare Workers Builds will deploy automatically using `wrangler.toml` (`npx wrangler deploy`).
