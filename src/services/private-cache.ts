/** Apply after handlers so redirects and error responses cannot accidentally be public. */
export function protectPersonalResponse(request: Request, headers: Headers): void {
  const path = new URL(request.url).pathname;
  const privatePath = ["/portfolio", "/briefing", "/api/watchlist", "/api/live/poll", "/admin", "/oauth", "/api/notify/status"]
    .some((prefix) => path === prefix || path.startsWith(`${prefix}/`));
  if (!privatePath && !headers.has("set-cookie") && ["GET", "HEAD"].includes(request.method)) return;
  headers.set("Cache-Control", "private, no-store");
  headers.set("CDN-Cache-Control", "no-store");
  headers.set("Cloudflare-CDN-Cache-Control", "no-store");
  const vary = headers.get("Vary")?.split(",").map((v) => v.trim()).filter(Boolean) ?? [];
  if (!vary.some((v) => v === "*" || v.toLowerCase() === "cookie")) vary.push("Cookie");
  headers.set("Vary", vary.join(", "));
}
