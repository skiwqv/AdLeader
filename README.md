# AdLedger

A small CRM for ad agencies: campaigns, clients and every dollar spent or earned, in one place.

## Demo accounts

| Role   | Email                | Can do                                       |
| ------ | -------------------- | -------------------------------------------- |
| Admin  | admin@adledger.demo  | Everything                                   |
| Viewer | viewer@adledger.demo | Look, filter and export; no forms or buttons |

The login page has a button for each, so there is no password to type.

## Run it

Needs Node 24 and pnpm (`npm i -g pnpm`).

```sh
pnpm install
pnpm dev
```

Open http://localhost:5173. The API runs inside the browser (MSW), so nothing else has to be started.
Changes to data last until the page is reloaded.

## Stack

Vue 3 (`script setup`), TypeScript, Vite, Pinia, TanStack Query and Table, Vue Router, VeeValidate with Zod,
Reka UI, Tailwind 4, Chart.js. Vitest and Playwright for tests.

```
packages/schemas   Zod schemas, types and money rules, shared by the app and the API
apps/web/src
  app              entry point, router with guards, layout, theme tokens
  features         auth, dashboard, transactions, campaigns, clients, settings
  shared           UI kit, list screen building blocks, helpers
  stores           session and settings
  mocks            the in-browser API and its seeded data
e2e                Playwright scenarios
design             the approved static prototype
```

A feature may import from `shared`, never the other way round; ESLint checks this.

## Decisions

- **Filtering, sorting and paging on the server.** There are 20,000+ transactions. The browser asks for one page
  and gets totals for the whole filter with it.
- **TanStack Query for server data, Pinia for the rest.** Caching, retries and refetching are solved in Query.
  Pinia keeps only what belongs to the user: session, theme, currency.
- **Filters live in the URL.** A link opens the same view, Back works, and a broken value falls back to the
  default instead of breaking the page. The same Zod schema parses the URL and the API request.
- **Forms are routes.** `/campaigns/new` opens a drawer over the list. One route guard covers access, and leaving
  the route is the single place that asks about unsaved changes.
- **Money is stored in USD.** The display currency is a setting. Amount filters in links are always in USD, so a
  link means the same to everybody.
- **A mock API in the production build.** The demo works as static files. Build with `VITE_API=real` to call a
  real API at the same paths.

## Checks

```sh
pnpm check      # lint, formatting, types, unit and component tests
pnpm test:e2e   # builds the app and runs it in a browser
```

Playwright needs a browser once: `pnpm exec playwright install chromium`. To use an installed one instead, set
`PW_CHANNEL` to `chrome` or `msedge`.

A pre-commit hook lints and formats staged files. CI runs lint, types, tests, the build and the browser tests on
every push to `main` and every pull request.

## Next

- API on Hono and Cloudflare D1, using the schemas from `packages/schemas`
- Row virtualization for long pages, live updates
