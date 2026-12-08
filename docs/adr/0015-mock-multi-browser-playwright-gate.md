# Mock multi-browser Playwright gate

The default local and PR Playwright gate runs the same mock-backed specs on Chromium, Firefox, and WebKit. Projects for those engines already existed; the gate now selects them so engine-specific UI and session bugs surface without inventing new scenarios or requiring Mongo credentials. Mobile device projects and live-Mongo `mongo-chromium` stay outside the default gate (`test:e2e:all` and `test:e2e:integration`).

## Considered Options

- Chromium-only default gate: fastest feedback, but misses Firefox/WebKit regressions that matter for family browsers.
- Include mobile-chrome and mobile-safari in the default gate too: broader coverage, but longer CI and more flaky viewport noise before core desktop engines are proven green.
- Separate optional Firefox/WebKit workflow: cheaper PRs, but coverage becomes easy to skip and drifts from `npm run check`.
- Extend the default mock gate to Chromium + Firefox + WebKit (chosen): reuses existing `mock*` flows, keeps the gate deterministic and Mongo-free, and leaves mobile/integration as explicit opt-in.
