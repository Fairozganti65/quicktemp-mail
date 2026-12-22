/*
 * Monetag integration hook.
 *
 * Monetag's standard website interstitial tag is usually configured from the
 * publisher dashboard (including frequency/capping). Do not invent a zone ID
 * or use Telegram Mini App SDK snippets on a normal website.
 *
 * Once Monetag approves your domain, add its exact website tag as instructed
 * in MONETAG_SETUP.md. If Monetag gives you a documented manual trigger with
 * a completion callback, connect it here. Until then, this safely continues
 * to email creation without pretending an ad was shown.
 */
window.QuickTempAds = {
  async beforeGenerate() {
    if (!window.QUICKTEMP_CONFIG.monetagEnabled) return { shown: false, reason: "not-configured" };
    if (typeof window.showApprovedMonetagInterstitial === "function") {
      try {
        await window.showApprovedMonetagInterstitial();
        return { shown: true };
      } catch (error) {
        console.warn("Monetag ad did not complete; continuing email generation.", error);
      }
    }
    return { shown: false, reason: "manual-trigger-not-configured" };
  }
};
