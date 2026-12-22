/* Public site settings. Do not put private API keys in this file. */
window.QUICKTEMP_CONFIG = {
  provider: "mailtm",
  defaultLifetimeMinutes: 30,
  maxLifetimeMinutes: 1440,
  pollIntervalMs: 12000,
  mailApiBase: "/api/mailtm",
  // Add only the official Monetag code supplied for your approved website.
  // See MONETAG_SETUP.md before enabling ads.
  monetagEnabled: false
};
