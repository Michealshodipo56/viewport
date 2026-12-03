# Manual acceptance checks

- Open at 360, 390, 768 and 1440 CSS pixels. Check that the page itself never overflows horizontally; the device strip and canvas can scroll intentionally.
- Submit example.com. Verify the frame has CSS width 1920 and height 1080, not the phone's width.
- Select each preset; inspect the frame dimensions and selected state.
- Enter 800 × 600, rotate, zoom and fit. Verify scale and status are updated.
- Try a site that disallows frames; verify the interface does not claim it loaded.
- Open settings, change theme, reload, and confirm persistence.
- Test keyboard focus, reduced-motion preferences, and fullscreen exit.
- Configure a real isolated renderer endpoint; request a PNG, switch presets, verify PNG dimensions, download, and check that stale requests do not overwrite the latest selection.
- Test offline and unavailable renderer behavior. Confirm no private addresses can be reached by the renderer.
- Review the real visual result on Android Chrome and desktop Chromium before marking this complete.
