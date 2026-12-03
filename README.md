# Viewport

A mobile-first, single-page responsive website preview workspace. Paste a public HTTP(S) URL, select a viewport, and inspect its layout without a laptop.

## Run locally

Requires Node.js 22+. Run `npm test` for the unit tests, then `npm start` and open http://localhost:4173.

The static frontend can also be hosted directly on Vercel (no framework or build step).

## Preview modes

- Live: a scaled, sandboxed iframe at the chosen CSS viewport size. Websites that prohibit embedding may not appear. A phone browser still uses its own browser engine and user agent.
- Capture: an optional remote screenshot endpoint, configured under Settings. The interface expects a POST with JSON `{url,width,height,fullPage}` and a successful PNG response. Capture is a snapshot, not live interaction. Only use a trusted endpoint that restricts outbound network access. No remote service is bundled or deployed in this initial version.

The browser never attempts to bypass a target website's frame restrictions. Do not use this tool for private or authenticated pages. Settings are stored locally on the device.
