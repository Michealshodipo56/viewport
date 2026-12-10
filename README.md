<div align="center">
  <a href="https://viewport-preview.vercel.app/"><img src="social-preview.jpg" alt="Viewport project preview" width="900"></a>

# Viewport

**Every screen. One place.**

[![Open live site](https://img.shields.io/badge/Open%20live%20site-A7CF62?style=for-the-badge&logo=vercel&logoColor=121212)](https://viewport-preview.vercel.app/)

</div>

Mobile-first tool for previewing public websites at custom desktop, tablet and phone sizes and capturing screenshots.

## At a glance

| Explore | What it does |
| --- | --- |
| **Preview** | Open a public URL at a preset or custom size. |
| **Inspect** | Compare desktop, tablet and phone layouts from one workspace. |
| **Capture** | Export screenshots when the target and configured renderer support it. |

## Run locally

Requires Node.js 22+.

```sh
npm test
npm start
```

Open [localhost:4173](http://localhost:4173).

Run `npm run build` to generate `dist/`, containing only the static frontend. The Vercel configuration uses this output. GitHub Actions runs unit tests and a mobile Chromium smoke test.

## Preview modes

- **Live:** with a configured production renderer, a persistent remote Chromium page accepts taps, scrolling and remote keyboard input. The camera captures that same page without navigation, at the selected dimensions (default 1363 × 936). Choose Visible screen or Entire page, and use Select area after a capture to crop the PNG. The renderer issues a short-lived session credential automatically. Without a renderer, Live uses a sandboxed iframe with the target site's embedding restrictions; Android cannot capture its private cross-origin state through browser APIs.
- **Capture:** starts a fresh temporary Chromium session for a screenshot. It does not inherit the Live page's current position or form entries.

The browser service requires an isolated, secured deployment. See [renderer setup](renderer/README.md). Do not enter passwords or private information on remotely rendered websites.

## Production configuration

Set `VIEWPORT_CAPTURE_ENDPOINT` to the verified HTTPS renderer `/capture` URL in Vercel Production and redeploy. The static build uses this URL to connect to `/session/*` automatically; ordinary visitors do not supply a key or endpoint. A local Settings override is available for trusted private installations. Keep a shared `VIEWPORT_SESSION_KEY` out of public frontend variables. The older stateless `/capture` route is disabled by default.

## Screenshot export

Open a website in Live, interact with it, select Visible screen or Entire page, and press the camera. The PNG uses native viewport pixels and is downloaded immediately; Select area opens the crop dialog for the latest PNG. On Android without a connected renderer, current-state capture is unavailable and the app explains the limitation without resetting the iframe. Full-page export is limited to 16,000 pixels in height and 24 megapixels. Sites requiring login, infinite feeds and sites that block automation may not be supported.
