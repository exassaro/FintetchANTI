# Demo mode

`/demo/*` is a public, fully offline walkthrough of Auditron. It reuses the real
pages, but swaps the API layer for a fixture-backed one.

## How it is isolated

- **No backend calls.** Pages get their API functions from `useDataSource()`
  (`src/data/DataSourceContext.jsx`). The live app passes `liveApi`
  (`src/data/liveDataSource.js`). The demo passes `demoApi`
  (`src/demo/demoDataSource.js`), which only reads the JSON in `fixtures/`.
  Nothing under `src/demo/` may import `axios` or `src/api/*`.
- **No shared state.** `DemoApp` is mounted outside `AuthProvider`, so it never
  reads or writes `auth_token`. Its pipeline state (`demo:pipeline`) and review
  decisions (`demo:review-decisions`) live in **sessionStorage**, never in the
  real app's `localStorage` keys. A refresh or deep link keeps the demo where
  it was, but every new tab or visit starts un-run, and "Exit demo" clears it.
- **Nothing is submitted.** Review decisions only go to `demo:review-decisions`.
  Retraining and the live news feed are not available in the demo.
- **Lazy-loaded.** The demo and its fixtures are a separate chunk, so signed-in
  users never download them.

## Files

| Path | Purpose |
| --- | --- |
| `public/demo/auditron-sample-transactions.csv` | 300 synthetic transactions (Schema A: description, vendor, category). These are fictional vendors, not real data. Dates are `DD-MM-YYYY` because the classifier parses dates with `dayfirst=True`, which swaps day and month in ISO dates. |
| `src/demo/fixtures/*.json`, `kpi-export.csv` | Saved backend responses for that CSV |
| `scripts/generate-demo-fixtures.mjs` | Regenerates the fixtures from a local backend |

## Regenerating fixtures

Regenerate whenever the models, analytics responses or sample CSV change.

1. Start the backend locally from the repo root, either with `docker compose up`
   or with `.\start_services.ps1` (needs PostgreSQL running with `gst_db`).
2. From `frontend/`, run the script with an existing account's credentials
   (bash shown; on PowerShell, set `$env:AUDITRON_EMAIL` etc. first):

   ```bash
   AUDITRON_EMAIL=you@example.com AUDITRON_PASSWORD='…' node scripts/generate-demo-fixtures.mjs
   ```

   The script needs Node 18+ and has no dependencies. It logs in, uploads the
   sample CSV, runs anomaly detection, calls every endpoint the demo needs, and
   writes `src/demo/fixtures/`.
   - Service URLs default to `localhost:8001–8004`. Override them with
     `AUDITRON_AUTH_URL`, `AUDITRON_CLASSIFICATION_URL`, `AUDITRON_ANOMALY_URL`
     and `AUDITRON_ANALYTICS_URL`.
   - Non-localhost URLs are refused unless `AUDITRON_ALLOW_REMOTE=1` is set,
     because the script creates real upload records.
3. Review the diff and commit the fixtures.

Before saving, the script sanitises the fixtures:

- the real upload id is replaced with `demo-sample`
- any `*token*`, `*password*`, `*secret*`, `*_path`, `*_file` key is dropped
- review rows keep only the fields the UI shows
- chatbot responses keep only `intent` and `response`

It aborts if the upload id or token still appears anywhere.

Until fixtures exist, the build still passes and `/demo` shows a
"demo data has not been generated yet" notice.

## Admin contact email

The login page popover and the demo's "Request access" links use
`VITE_ADMIN_CONTACT_EMAIL`. If it isn't set, they fall back to
`shahinproffesional@gmail.com`. To change the address, set the variable in Vercel →
Project → Settings → Environment Variables and redeploy.
