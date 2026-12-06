# Type Forge

Type Forge is an offline-first typography studio prototype built with Vue 3 and plain JavaScript. The live proof is the landing screen; the drawers contain the type tester, outline study, spacing lab, font pairing, export tools, and runtime inspector.

## Run locally

```sh
npm ci
npm run dev
```

Production verification:

```sh
npm test
npm run build
```

The app has no TypeScript source or TypeScript compiler dependency. Its three bundled OFL font families and licenses are in `public/fonts/`. The PWA service worker is registered for production builds and caches the shell and fonts for offline use.

## Implemented paths

- Client-side sfnt directory and core metrics parsing, including `fvar` axes, for TTF/OTF and WOFF (WOFF2 renders in the browser but the local table inspector currently does not decode its metadata).
- Cubic Bézier evaluation, quadrature length, subdivision, outline area, winding and point-in-outline, with JavaScript tests and a Rust mirror.
- Live browser shaping, detected variable-axis sliders, feature toggles, proof editing and metric readouts.
- Editable closed-outline study with draggable anchors; SVG and installable single-glyph OTF export.
- Font-outline-based pair distance estimates, lowercase ink-area consistency, metadata-driven pairing, CRC32-checked share codes and QR rendering.
- Local IndexedDB project/profile/font stores and autosave; downloadable JSON backup.
- A valid ZIP webfont kit containing the original font source and selected CSS/specimen/tokens. It is explicitly full-font and not subsetted.
- One-tap Android package route: a real built artifact is used if present at `/downloads/type-forge.apk`; otherwise the app downloads a ZIP-structured bootstrap named `.apk`, with an included README explaining that Android cannot install it. A SHA-256 is calculated in the browser.

## Current scope boundaries

A Capacitor Android project is configured for `com.typeforge.app` with minSdk 24 and a debug-signed `assembleRelease` workflow. The version-tag workflow builds and attaches `type-forge.apk` plus its SHA-256 sidecar to a GitHub release. The app checks the latest public release through `/api/latest-apk`; before an APK release exists or when GitHub is unreachable, it downloads a ZIP bootstrap named `.apk` whose README clearly states it is not installable. The debug signing key is for test distribution only; production distribution should use a protected release keystore.

Camera tracing, microphone/gamepad integrations, native sensor plugins, cloud sync, font subsetting, full multi-glyph font authoring, batch kerning workers, and Rust/WASM or Go runtime parity are not active in the web app. The Go manifest/pair-score API and Rust math mirror are source-level components; the Inspector intentionally does not claim runtime parity. Imported WOFF2 files can render via `FontFace`, but require TTF/OTF/WOFF input for local binary table inspection.
