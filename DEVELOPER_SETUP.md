# Developer setup

Use Node.js 22.12+ with npm. Node 20.19+ also satisfies the Vite engine range. React 19, its matching DOM and React Is packages, Vite 7, the React plugin 5, and Vitest 3 are recorded in the npm lockfile. Use `npm ci` to install those exact versions.

## Environment

Copy `.env.example` to `.env.local` to override defaults. Vite exposes `VITE_` variables to the browser. Use them only for public configuration.

| Variable             | Default               | Behavior                                    |
| -------------------- | --------------------- | ------------------------------------------- |
| VITE_APP_NAME        | ContentStudio         | Browser title and workspace name            |
| VITE_APP_MODE        | Vite mode             | Mode displayed in Developer Tools           |
| VITE_ENABLE_MOCK_API | true                  | Selects the local mock adapter              |
| VITE_ENABLE_DEVTOOLS | true in development   | Enables the development route and inspector |
| VITE_SUPABASE_URL    | unset                 | Public Supabase project URL                  |
| VITE_SUPABASE_ANON_KEY | unset               | Public Supabase anon/publishable key         |
| VITE_API_BASE_URL    | Supabase Edge API     | Optional custom frontend API URL             |

## Commands

| Command                    | Purpose                                 |
| -------------------------- | --------------------------------------- |
| `npm run dev`              | Development server                      |
| `npm run build`            | Type-check and build the production SPA |
| `npm run preview`          | Preview the built SPA                   |
| `npm run lint`             | ESLint and React Hooks checks           |
| `npm run typecheck`        | TypeScript check                        |
| `npm run format`           | Format source and Markdown              |
| `npm test`                 | Run the Vitest suite                    |
| `npm run test:unit`        | Unit-only tests                         |
| `npm run test:integration` | Integration-only tests                  |
| `npm run test:e2e`         | Playwright Chromium tests               |

Run `npx playwright install chromium` once before browser tests. To use an existing Chromium-family installation, set `PLAYWRIGHT_CHROMIUM_EXECUTABLE` to its executable path. Playwright starts its own Vite server on port 4175. Set `PLAYWRIGHT_PORT` if that port is occupied.

## Hosting

Deploy `dist/` to Cloudflare Pages. The `public/_redirects` file maps SPA routes to `index.html` so direct reloads work. Production builds omit the Developer Tools route. Hosted mode uses Supabase Auth and Edge Functions; configure GitHub OAuth callback/redirect allowlists and server-only Groq/WordPress/worker secrets as described in the README.

The GitHub Actions workflow validates and deploys through Wrangler when `CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_ACCOUNT_ID`, `CLOUDFLARE_PAGES_PROJECT`, `VITE_SUPABASE_URL`, and `VITE_SUPABASE_ANON_KEY` are configured.

## Windows verification

Vite 7 can fail to resolve source modules when a Windows parent directory contains `#`. A checkout or file copy into a path such as `D:\Projects\ContentStudio` works around this for development, builds, and tests. Keep `package-lock.json` with the source and install dependencies in the copy with `npm ci`. Use `npm run preview` from the original workspace to serve the included `dist/` build.
