# Viewport — final implementation handoff

Repository: https://github.com/Michealshodipo56/viewport
Production URL: https://viewport-preview.vercel.app
Branch: main
Vercel project: viewport (personal Hobby team).

## Goal

Finish the existing single-page responsive website preview tool. The main user workflow is to paste a public website URL on a phone, choose a desktop or other screen size and inspect the result. Do not rebuild the design or add unrelated features. Keep the mobile-first, minimal charcoal/lime canvas.

## Existing implementation

- Dependency-free HTML, CSS and JavaScript frontend. Run npm start for local development and npm run build for static dist/.
- Seven presets, custom dimensions, rotation, fit/zoom, fullscreen, refresh, theme settings, sandboxed iframe preview, static screenshot capture/download.
- Live mode uses the local browser and is limited by target embedding policies. Capture mode uses a real desktop Chromium context; it is a screenshot, not a remote interactive session.
- Renderer is in renderer/. It includes URL and DNS validation, pinned outbound proxy, rate/concurrency limits and a deadline-bound worker. It is not yet deployed. Review renderer/README.md before running.
- GitHub Actions runs frontend and renderer unit tests plus a mobile Chromium smoke test. Earlier unit tests passed. A prior browser run failed because the URL input intercepted Preview button taps; the layout and regression assertions have since been updated. Check the latest run rather than assuming the fix passed.
- The initial 100-commit requirement has already been met. Continue meaningful commits; no artificial commit padding.

## Remaining tasks in order

1. Pull latest main and inspect current CI. Run npm run check, npm test, npm --prefix renderer test, npm run build, and browser smoke tests after installing the pinned Playwright dependency and Chromium. Fix actual issues. Review screenshot artifacts; verify the page at 360, 390, 768, 1366 and 1920 pixels. Check that URL controls do not overlap, device presets set actual iframe CSS dimensions, zoom/fit and fullscreen work, and reduced-motion preferences are honored.
2. Obtain authorized access to the user's Oracle infrastructure; do not assume credentials or deploy into the AI account. Prefer an isolated VM or sandbox-capable container separated from existing backend applications. Inspect capacity and current services; do not modify existing Caddy routes or expose private data. If an isolated environment cannot be secured, stop and ask the user.
3. Upgrade/review the browser dependency for security, lock dependencies, run Chromium as non-root with its sandbox enabled. Enforce OS-level egress restrictions against internal networks, cloud metadata, loopback (except the renderer proxy), link-local/reserved addresses and IPv6 unless filtered. Allow only the necessary DNS and public HTTP(S) destinations. Verify redirect and subresource restrictions, worker cleanup, request bounds and rate/abuse controls. CORS alone is not authentication; do not expose a raw open proxy.
4. Configure the renderer with VIEWPORT_ORIGIN=https://viewport-preview.vercel.app, an isolated listener and an HTTPS reverse proxy. Use a dedicated hostname; no credentials in source. Verify health, a real public website capture, PNG dimensions, failure paths and isolation. Add monitoring and resource limits.
5. Set the public Vercel Production variable VIEWPORT_CAPTURE_ENDPOINT to the verified HTTPS /capture URL (no credentials or tokens). Redeploy the frontend. The static build embeds this URL as the default, so ordinary users should not have to configure Settings. Verify live mode for an embeddable site and Capture mode for a non-embeddable public site. Ensure production is accessible without unintended Vercel login, after confirming authorization.
6. Test on actual Android Chrome if possible and desktop Chromium. Verify fresh visitor capture, preset changes, custom dimensions, screenshot download, error recovery and refresh. Record results and limitations; do not claim universal website support or interactive remote mode.
7. Push verified fixes, confirm production deployment and CI status, and provide the final URL and remaining limitations. Do not add accounts, pricing, a marketing page or other unrelated scope.

Read docs/design.md and docs/manual-test.md for the existing design and acceptance criteria. Never ask the user to paste SSH keys, cloud credentials or API secrets into chat; use their authorized environment.

## Screenshot feature upgrade

Deploy the latest renderer before enabling capture in production. Verify `fullPage: true` returns the entire finite page at the chosen viewport width, respects 16,000 px height / 24 megapixel and response limits, and displays without distortion. Test visible-screen capture, full-page capture, local selected-area PNG export (including touch scrolling/drawing), oversized-page failure, lazy-loaded content and downloaded pixel dimensions. A static capture starts a new remote browser session; it does not inherit scroll position or logged-in state from Live mode.

## Latest screenshot blocker and requested default

The user requested 1363 × 936 as the default desktop viewport; Full HD remains available separately. The screenshot UI and test suite exist, but the Vercel project had no environment variables configured when inspected. The production capture service must be securely deployed and its HTTPS URL set in VIEWPORT_CAPTURE_ENDPOINT, then the frontend redeployed and tested against the actual endpoint. Do not treat mocked capture tests as production verification. The camera button starts capture from Live mode; once a PNG exists it downloads it.

## Current-state screenshot requirement (supersedes camera behavior above)

The camera must preserve the actual page state (current navigation, scroll position, form values and UI interactions) and export the selected viewport size, default 1363 × 936. Do not replace this with a fresh navigation to the original URL. Desktop live mode now uses permission-based browser region capture when available; Android Chrome lacks the required API. It preserves the iframe on unsupported devices and offers a separately labeled fresh screenshot. For exact native-resolution mobile capture, implement an authenticated, isolated persistent remote Chromium session: open a public URL once, stream frames to the mobile canvas, forward pointer/keyboard/scroll/resize events to the same page, capture that same page on camera click without navigation, and return PNG at its actual viewport dimensions. Add session-bound authorization, strict TTL and concurrency quotas, bounded inputs, network/firewall isolation, explicit logout/cleanup, and real Android end-to-end verification. Do not expose unrestricted remote browsing or log sensitive user inputs. Existing stateless /capture cannot meet this requirement merely by being deployed. Keep the current iframe mode as a lightweight option; clearly label limitations. The remote session is not yet implemented.

## Interactive session implementation update

The earlier statement that persistent sessions are unimplemented is superseded: `renderer/lib/sessions.mjs`, `session-browser.mjs`, `session-input.mjs`, `renderer/server.mjs`, `src/remote-session.js` and `src/app.js` now provide an opt-in, private single-session prototype. API `/session/{open,frame,input,resize,reload,capture,close}` requires `VIEWPORT_SESSION_KEY` (>=32 random characters) and a random session ID for subsequent actions. Live mode uses it when the trusted HTTPS /capture URL and key are entered in Settings. The camera requests PNG from the same page, not a fresh URL. It polls JPEG frames, supports tap, swipe, scroll and a basic remote keyboard. Idle and absolute TTL, one active session, bounded dimensions/input, proxy and Chromium sandbox are present. This is not a production-ready multi-user remote browser. Key is in memory only; no public env var may contain it. Deploy only behind authenticated access and a strict egress firewall in an isolated environment; audit browser resource usage and dependency versions, quotas, SSRF (including DNS rebinding, WebSockets, cloud metadata, IPv6), process cleanup and denial-of-service. Disable or authenticate the older stateless capture endpoint before public exposure. Prefer per-user short-lived scoped access rather than a shared key; remove manual setup only once secure auth exists. Improve frame/input responsiveness, keyboard behavior, resize races, navigation visibility, error recovery and session expiration as needed. Do not silently switch from an existing iframe into a fresh session on camera click. Start interactive mode before navigating. Verify actual Android: interact with a controlled fixture (scroll, type text, open a menu, navigate to another route), capture without reload, compare PNG dimensions and retained content at 1363x936 and a custom size, capture entire page and selected crop, confirm subsequent interactions and screenshot repeat, test cleanup and error paths. Automated unit tests are not a substitute for this test. No Oracle backend deployment has been performed from this chat.
