# Viewport

A mobile-first, single-page responsive website preview workspace. Paste a public HTTP(S) URL, select a viewport, and inspect its layout without a laptop.

## Run locally

Requires Node.js 22+. Run `npm test` for the unit tests, then `npm start` and open http://localhost:4173.

Run `npm run build` to generate `dist/`, containing only the static frontend. The Vercel configuration uses this output. GitHub Actions runs unit tests and a mobile Chromium smoke test.

## Preview modes

- Live: a scaled, sandboxed iframe at the chosen CSS viewport size. Websites that prohibit embedding may not appear. A phone browser still uses its own browser engine and user agent. The frame is sandboxed without same-origin access, so some embedded applications may be restricted. Capture uses a desktop Chromium context instead.
- Capture: an optional remote screenshot endpoint, configured under Settings. The interface expects a POST with JSON `{url,width,height,fullPage}` and a successful PNG response. Capture is a snapshot, not live interaction. Only use a trusted endpoint that restricts outbound network access. A standalone Chromium renderer is included in `renderer/`. It is not deployed by the repository; see [renderer setup](renderer/README.md).

The browser never attempts to bypass a target website's frame restrictions. Do not use this tool for private or authenticated pages. Settings are stored locally on the device.

## Production capture configuration

Set `VIEWPORT_CAPTURE_ENDPOINT` in the Vercel project's Production environment to the public HTTPS `/capture` endpoint and redeploy the frontend. This is a public URL, not a secret. It becomes the default for all visitors, while a non-empty local Settings override takes precedence. Do not place tokens or credentials in this variable. The renderer must permit the exact production frontend origin and enforce isolation and abuse controls before being exposed.

## Troubleshooting previews

| Symptom | What to check |
| --- | --- |
| Live preview is blank or refused | The target may prohibit iframe embedding. Open it in a separate tab or use Capture mode with a trusted renderer. |
| The site looks different on a phone | Live mode changes the CSS viewport, not the device's browser engine or user agent. Use Capture mode for a desktop Chromium snapshot. |
| Capture is unavailable | Check that a trusted renderer is configured and that its HTTPS endpoint ends in `/capture`. A successful `/health` response only confirms the renderer server is reachable. |
| A capture shows incomplete content | Some pages load content asynchronously or depend on slow backend services. A snapshot may not represent a fully loaded page; verify the target directly before sharing it. |

## Screenshot export

Select **Capture**, choose **Visible screen** or **Entire page**, and submit a public URL. Use the camera button to download the original PNG, or **Select area** to scroll to a section, tap **Draw selection**, drag a region and download it. The crop editor also supports exact pixel coordinates. Captures are a fresh remote rendering of the URL, not a screenshot of the current cross-origin live frame or its private session. Full-page mode requires an updated renderer and is limited to 16,000 pixels in height and 24 megapixels; very long pages may need smaller dimensions or visible-screen capture.

### Camera button in Live mode

In supported desktop Chromium browsers the camera requests permission to capture the current Viewport tab, crops to the visible preview, and downloads the current rendered state without reloading the iframe. Choose the current tab, with the entire preview fitted on screen. Output uses the chosen viewport dimensions; a smaller visible region is upscaled and is not a native-resolution render. On Android Chrome, live screen capture is unavailable through browser APIs. Use the phone screenshot shortcut for the visible preview, or explicitly select Capture for a new remote render. A persistent remote interactive browser is required for native-resolution, current-state screenshots on Android. It is not implemented or deployed.

## Interactive remote Live mode (prototype)

The renderer now includes a persistent browser session API. Set a server-side `VIEWPORT_SESSION_KEY` of at least 32 high-entropy characters to enable it, and use the trusted HTTPS `/capture` endpoint and corresponding access key in Viewport Settings. The key stays in tab memory, never the Vercel public environment or local storage. Once configured, Live mode opens a remote Chromium page; tapping and swiping send clicks and scroll, the remote keyboard sends entered text, and the camera exports the same page at the chosen dimensions. Frame updates use JPEG polling; PNG captures use the actual page at device scale 1. Existing iframe mode remains the fallback if no key is entered. This is a private single-session prototype, not a public multi-user service. Do not enter passwords or private information on remote pages. Production deployment requires authenticated access, hardened isolation and real Android tests. Full-page capture is bounded and may affect page layout temporarily. See HANDOFF.md for remaining work.
