# Monetag setup (website)

This package does **not** contain a live Monetag zone ID because that ID and tag must come from your own approved Monetag publisher account.

1. Register at https://monetag.com/ and add your real website domain.
2. Complete website verification and wait for approval.
3. In the Monetag dashboard, choose a website ad format that supports interstitial/full-screen ads. Copy the exact website tag/integration code provided for your domain.
4. Read the current Monetag instructions for frequency capping and ad placement. Set a conservative frequency first.
5. Add the official tag to `index.html` exactly where Monetag instructs. Do not use a Telegram Mini App SDK on a normal website.
6. If Monetag provides a documented manual JavaScript trigger and a completion/close callback for your website format, implement that callback as `window.showApprovedMonetagInterstitial()` in `ads.js`, then set `monetagEnabled: true` in `config.js`.
7. If Monetag only provides automatic interstitial delivery, it cannot be honestly guaranteed that each Generate button click will show exactly one ad and that the app can wait for its close event. In that case, let Monetag's own frequency/capping system control delivery; do not create a fake ad overlay or count button clicks as impressions.

The email-generation flow is intentionally non-blocking until a real, documented ad callback is configured. This prevents visitors from being trapped if an ad is blocked or fails to load.

Official resources:
- https://monetag.com/
- https://help.monetag.com/
- https://www.monetag.com/formats/interstitial-ads/
