# QuickTemp Mail - Fix & Update Notes

This package fixes all identified issues across the 10 project files:

1. **`worker.js` (HTTP 403 fix):**
   - Replaced blanket browser header forwarding with a strict allowlist (`Accept`, `Content-Type`, `Authorization`, and `User-Agent: QuickTempMail-Worker/1.0`).
   - Stops forwarding `Origin`, `Referer`, `Cookie`, and `Sec-Fetch-*` / `Sec-Ch-*` headers that commonly trigger `403 Forbidden` responses from Mail.tm / WAF.
   - Added `Cache-Control: no-store` on proxied API responses.
2. **`app.js`, `index.html`, `styles.css` (OTP extraction & display):**
   - Added automatic OTP code detection (`extractOtp()`) on incoming messages and full message bodies (including HTML-only emails stripped safely to plain text).
   - Added a **Latest OTP Detected** banner above the inbox with a **Copy OTP** button, per-row `OTP: ...` pills, toast notifications, and an OTP box inside the message modal.
   - Added `deleteAccountBestEffort()` cleanup when generating a new email, clearer `403`/`429` hints, and timer sync with `config.js`.
3. **`styles.css` (selector fix):**
   - Fixed `.trust-row span: first-letter` → `.trust-row span:first-letter`.
4. **`README.md` & `FIXES.md`:**
   - Updated documentation to match the OTP features, header allowlist, and cleanup behavior.

## Deployment
Upload/extract all files into your repository root and deploy with:

```bash
npx wrangler deploy
```
