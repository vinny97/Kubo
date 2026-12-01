# Deploying KUBO on Render

KUBO is designed to run locally. A public deployment controls AI employees and
may hold third-party integration credentials, so deploy it only with the password
protection and persistent storage described below.

## Web service settings

- **Runtime:** Node
- **Branch:** `main`
- **Root directory:** leave empty
- **Build command:** `npm ci && npm run build`
- **Start command:** `npm start`
- **Health check path:** `/healthz`

## Environment variables

Set these in Render's **Environment** page. Do not commit their values.

| Key | Value |
| --- | --- |
| `HOST` | `0.0.0.0` |
| `PIXEL_OFFICE_ALLOW_REMOTE` | `1` |
| `KUBO_PASSWORD` | A unique, long owner password |
| `KUBO_SESSION_SECRET` | A separate long random secret |
| `PIXEL_OFFICE_SAMPLES` | `0` |

Render provides `PORT` and `RENDER_EXTERNAL_HOSTNAME` automatically. KUBO uses
the first for its HTTP server and trusts the latter as the allowed public host.

## Storage choices

### No persistent disk — demo mode

No disk has an ephemeral filesystem. KUBO works while the service is running,
but its configuration, employees, memories, activity, task history and provider
or integration setup are lost whenever Render restarts or redeploys the service.
Do **not** set `KUBO_HOME` in this mode.

### Persistent office — optional paid storage

Attach a persistent disk and mount it at `/var/data`, then set
`KUBO_HOME=/var/data/kubo`. This preserves KUBO's local workspace across
deploys and restarts. Keep the service to one instance: KUBO's local data folder
is single-writer.

