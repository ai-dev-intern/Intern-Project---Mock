# Test report

Run date **8 December 2026**

Verification used Node.js 24.20.0, npm 11.19.0, Vitest 3.2.7, Vite 7.3.8, Playwright 1.65.2 and the locally installed Chrome browser on Windows. Mock data and publishing were used throughout.

| Check | Result | Evidence |
| --- | --- | --- |
| ESLint | PASS | No lint errors or warnings on the final run |
| TypeScript | PASS | Standalone type check and the type check included in the production build |
| Vitest unit tests | PASS | 8 tests covering transformation, counters, platform validation, readiness, draft persistence, publishing transitions, and chart date boundaries |
| Vitest integration tests | PASS | 4 tests covering selected-platform generation, draft operations, partially failed publishing and retry, request errors, and scheduled processing |
| Playwright core publishing workflow | PASS | Dashboard, platform selection, generation, independent edits, readiness, draft save, approval, simulated publishing, history, and reload |
| Playwright partial publishing failure | PASS | Developer simulator rejected one platform and the history retry succeeded |
| Playwright responsive controls | PASS | Mobile navigation, horizontal viewport fit, dark theme, and keyboard search |
| Playwright interview and scheduling | PASS | Interview generation, scheduling, calendar selection, and schedule cancellation after correcting the test locator for Chrome’s locale |
| Production build and preview | PASS | Vite built the app. Chrome opened its dashboard in the original workspace and verified that the Developer Tools route was unavailable |
| Source commands run directly from the supplied path | FAIL | Vite failed to resolve source paths containing `#`. Build and source-driven tests ran from a clean temporary copy. The resulting `dist/` build previews from the supplied workspace |
| Live Postiz integration | BLOCKED | Live provider integration is future work and no gateway or real accounts were configured |

The production build emitted non-fatal Rollup annotation warnings from Zod. No external API credentials or backend were used.
