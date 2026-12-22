/*
 * Monetag Direct Link integration with single-flight lock + cooldown.
 * Opens at most one ad tab per click on Generate Email / New.
 */
window.QuickTempAds = (() => {
  let inFlight = false;
  let lastOpenedAt = 0;

  async function beforeGenerate() {
    const cfg = window.QUICKTEMP_CONFIG || {};
    const url = (cfg.monetagDirectLink || "").trim();
    if (!cfg.monetagEnabled || !url) {
      return { shown: false, reason: "not-configured" };
    }

    const now = Date.now();
    const cooldownMs = Number(cfg.adCooldownMs) || 1500;
    if (inFlight || now - lastOpenedAt < cooldownMs) {
      return { shown: false, reason: "guarded" };
    }

    inFlight = true;
    lastOpenedAt = now;
    try {
      window.open(url, "_blank", "noopener,noreferrer");
      return { shown: true };
    } finally {
      setTimeout(() => {
        inFlight = false;
      }, cooldownMs);
    }
  }

  return { beforeGenerate };
})();
