/**
 * QuickTemp Mail - Cloudflare Worker + Static Assets
 * Proxies same-origin /api/mailtm/* requests to the Mail.tm API.
 * All other requests are served from the bundled static assets.
 */
const MAIL_API_ORIGIN = "https://api.mail.tm";
const API_PREFIX = "/api/mailtm";

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (url.pathname === API_PREFIX || url.pathname.startsWith(`${API_PREFIX}/`)) {
      if (request.method === "OPTIONS") {
        return new Response(null, {
          status: 204,
          headers: {
            "Access-Control-Allow-Origin": url.origin,
            "Access-Control-Allow-Methods": "GET, POST, PATCH, DELETE, OPTIONS",
            "Access-Control-Allow-Headers": "Accept, Content-Type, Authorization",
            "Access-Control-Max-Age": "86400",
            "Vary": "Origin"
          }
        });
      }

      const upstreamUrl = new URL(MAIL_API_ORIGIN);
      const upstreamPath = url.pathname.slice(API_PREFIX.length) || "/";
      upstreamUrl.pathname = upstreamPath;
      upstreamUrl.search = url.search;

      const headers = new Headers(request.headers);
      headers.delete("host");
      headers.delete("cf-connecting-ip");
      headers.delete("cf-ipcountry");
      headers.delete("cf-ray");

      const upstreamRequest = new Request(upstreamUrl.toString(), {
        method: request.method,
        headers,
        body: ["GET", "HEAD"].includes(request.method) ? undefined : request.body,
        redirect: "manual"
      });

      try {
        const upstreamResponse = await fetch(upstreamRequest);
        const responseHeaders = new Headers(upstreamResponse.headers);
        responseHeaders.set("Access-Control-Allow-Origin", url.origin);
        responseHeaders.set("Vary", "Origin");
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
