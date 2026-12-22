/**
 * QuickTemp Mail - Cloudflare Worker + Static Assets
 * Proxies same-origin /api/grabmail/* requests to the GrabMail free API.
 * All other requests are served from the bundled static assets.
 */
const GRABMAIL_API_ORIGIN = "https://grabmail.io/api/v1";
const API_PREFIX = "/api/grabmail";

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (url.pathname === API_PREFIX || url.pathname.startsWith(`${API_PREFIX}/`)) {
      if (request.method === "OPTIONS") {
        return new Response(null, {
          status: 204,
          headers: {
            "Access-Control-Allow-Origin": url.origin,
            "Access-Control-Allow-Methods": "GET, DELETE, OPTIONS",
            "Access-Control-Allow-Headers": "Accept, Content-Type",
            "Access-Control-Max-Age": "86400",
            "Vary": "Origin"
          }
        });
      }

      const upstreamPath = url.pathname.slice(API_PREFIX.length) || "/";
      const upstreamUrl = new URL(`${GRABMAIL_API_ORIGIN}${upstreamPath}`);
      upstreamUrl.search = url.search;

      const headers = new Headers();
      headers.set("Accept", "application/json");
      headers.set("User-Agent", "QuickTempMail-Worker/2.0");

      const upstreamRequest = new Request(upstreamUrl.toString(), {
        method: request.method,
        headers,
        redirect: "manual"
      });

      try {
        const upstreamResponse = await fetch(upstreamRequest);
        const responseHeaders = new Headers(upstreamResponse.headers);
        responseHeaders.set("Access-Control-Allow-Origin", url.origin);
        responseHeaders.set("Vary", "Origin");
        responseHeaders.set("Cache-Control", "no-store");
        responseHeaders.delete("content-encoding");
        responseHeaders.delete("content-length");

        return new Response(upstreamResponse.body, {
          status: upstreamResponse.status,
          statusText: upstreamResponse.statusText,
          headers: responseHeaders
        });
      } catch (error) {
        return Response.json(
          { message: "The temporary email provider is currently unreachable. Please try again later." },
          { status: 502, headers: { "Cache-Control": "no-store" } }
        );
      }
    }

    return env.ASSETS.fetch(request);
  }
};
