# QuickTemp Mail

A responsive temporary-email website using the Mail.tm API through a same-origin Cloudflare Worker proxy.

## Files

- `worker.js` — Cloudflare Worker; forwards `/api/mailtm/*` requests to Mail.tm using a strict header allowlist and serves the site assets.
- `wrangler.toml` — Cloudflare Worker and Static Assets configuration.
- `index.html` — page structure, including the live OTP banner and modal OTP box.
- `styles.css` — responsive styling.
- `app.js` — temporary inbox workflow with automatic OTP detection, copy controls, and previous-account cleanup.
- `config.js` — public site settings; API requests use `/api/mailtm` on the same origin.
- `ads.js` — ad integration hook.
- `FIXES.md` and `MONETAG_SETUP.md` — project notes.

## Deploy with Cloudflare

Deploy this folder as a **Worker with Static Assets**, using `wrangler.toml` as the configuration. The Worker entry point must be `worker.js`; the assets directory is the project root and the binding name must be `ASSETS`.

The API routes `/api/mailtm` and `/api/mailtm/*` must run through the Worker before static asset handling. Do not deploy this project as a static-assets-only site, because the API proxy will not run.

For a Git-connected deployment, connect this repository to Cloudflare Workers Builds and ensure the build/deploy command uses Wrangler, for example `npx wrangler deploy`. The repository root must contain `wrangler.toml`, `worker.js`, and the website files.

## Provider and service limitations

This project depends on the third-party Mail.tm service. Domains, availability, rate limits, delivery, retention and terms are controlled by Mail.tm and may change. Confirm that your intended public use and traffic are permitted before launch. This is not a private mail server and should not be used for banking, sensitive accounts, password recovery or confidential messages.

The 30-minute timer is a browser-session expiry. It attempts best-effort account deletion when the timer runs or when generating a new email, but is not a guaranteed server-side TTL. Closing the browser or clearing session storage may prevent the deletion request from running.

## Monetag

No ad zone ID or real ad tag is included. Add only the exact website tag supplied for your approved site, following `MONETAG_SETUP.md`. Confirm any frequency-capping or manual-trigger behavior with Monetag before promising one ad per email generation.

## Before public launch

- Add accurate Privacy Policy and Terms pages and real contact details.
- Confirm Mail.tm permits the intended public use.
- Add abuse prevention, rate limiting and monitoring appropriate to the service.
- Test email creation, message polling and message reading on the deployed domain.
