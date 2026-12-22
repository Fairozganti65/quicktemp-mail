# QuickTemp Mail - GrabMail Migration Notes

This update replaces **Mail.tm** (which returned HTTP 403 to Cloudflare Workers) with **GrabMail** (`https://grabmail.io/api/v1`):

1. **`worker.js` & `wrangler.toml`:**
   - Proxies `/api/grabmail/*` to `https://grabmail.io/api/v1/*` using a clean header allowlist (`Accept: application/json` and `User-Agent: QuickTempMail-Worker/2.0`).
   - Added `/sitemap.xml` and `/robots.txt` handlers in `worker.js` (with proper `application/xml` and `text/plain` headers) and listed them in `run_worker_first` inside `wrangler.toml` to fix the Google Search Console "Sitemap is HTML" error.
   - Added `[observability.logs]` enabled in `wrangler.toml` to stay in sync with your Cloudflare dashboard.
2. **`config.js` & `app.js`:**
   - Switched to GrabMail's keyless REST API:
     - `GET /mailbox?address=...` (returns 200 with `count: 0` when empty)
     - `GET /message/{id}?mailbox=...`
   - Instant address generation using GrabMail public domains (`grabmail.io`, `mixozia.com`, `linqmail.com`) — no `/domains` or `/accounts` call required, so **Generate Email** works immediately without 403 errors.
   - Kept automatic OTP detection banner, `OTP:` row pills, toast notifications, and modal OTP copy box.
3. **`index.html`:**
   - Updated provider credit and FAQ text to GrabMail and polling note to 8 seconds.
