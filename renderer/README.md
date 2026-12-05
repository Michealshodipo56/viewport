# Chromium capture renderer

This service returns a PNG of a public site at an explicit desktop Chromium viewport. It does not provide a live remote browser.

## Before deployment

Use a dedicated, non-root, sandbox-capable container or VM, with no application secrets, cloud credentials, or sensitive mounts. Do **not** run this renderer directly alongside private backend services. Enforce outbound network restrictions at the OS/container firewall: deny private, loopback (except its own local proxy), link-local, metadata, reserved and internal networks; deny IPv6 unless equivalently filtered; permit DNS to a trusted resolver and public TCP 80/443 only. Run Chromium with its sandbox enabled. Proxy validation is defense in depth, not a substitute for network isolation. Do not publicly expose the endpoint before testing isolation and adding an external authentication or abuse-control layer.

## Setup

With Node.js 22+, inside the isolated environment:

```sh
cd renderer
npm install
npx playwright install --with-deps chromium
VIEWPORT_ORIGIN=https://YOUR-FRONTEND.vercel.app PORT=4174 npm start
```

Place an HTTPS reverse proxy in front of port 4174. Set the exact production frontend origin (no trailing slash). The default bind address is loopback; keep the proxy endpoint private. Set the reverse proxy's request body limit to 4 KiB and timeout to 45 seconds. Add rate limits or authentication at the proxy: CORS is not authentication. The app limits one concurrent capture and six captures per minute per observed client IP.

In Viewport Settings, enter the HTTPS endpoint ending in /capture and select Capture mode.

## Contract

POST /capture, Content-Type application/json: `{"url":"https://example.com","width":1920,"height":1080,"fullPage":false}`. Returns image/png or an HTTP error. GET /health checks the server only. Supports public IPv4 destinations on standard web ports and viewport captures up to nine million pixels. Set fullPage to true for a top-to-bottom screenshot at the selected width, with a 16,000-pixel height and 24-megapixel limit. Oversized pages fail rather than being silently truncated. The renderer makes a bounded scroll pass to trigger common lazy-loaded sections; infinite feeds and delayed content are not guaranteed. Region selection is performed locally on the captured PNG. Some sites may block headless browsers, need IPv6, or require login; these are unsupported.

## Verification

Run `npm test` for validation and network-policy unit tests. Before exposing the service, verify metadata/private network access is blocked at the firewall, check Chromium sandbox availability, test real captures and redirect/subresource failures, and monitor resource usage. Browser integration and production deployment are not yet verified.
