/* Public site settings. Do not put private API keys in this file. */
window.QUICKTEMP_CONFIG = {
  provider: "grabmail",
  publicDomains: ["grabmail.io", "mixozia.com", "linqmail.com"],
  defaultLifetimeMinutes: 30,
  maxLifetimeMinutes: 1440,
  pollIntervalMs: 8000,
  mailApiBase: "/api/grabmail",
  // Add only the official Monetag code supplied for your approved website.
  // See MONETAG_SETUP.md before enabling ads.
  monetagEnabled: false
};
