# Deploying KUBO on Render

KUBO is designed to run locally. A public deployment controls AI employees and
may hold third-party integration credentials, so use a private deployment and
persistent storage when you move beyond testing.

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
| `PIXEL_OFFICE_SAMPLES` | `0` |

Render provides `PORT` plus a public hostname or URL automatically. KUBO uses
the first for its HTTP server and trusts either `RENDER_EXTERNAL_HOSTNAME` or
`RENDER_EXTERNAL_URL` as the allowed public host. If your service does not
provide either value, set `PIXEL_OFFICE_ALLOWED_HOSTS` to its exact public
hostname (for example, `kubo-370d.onrender.com`) and redeploy.

With Auto-Deploy set to **On Commit**, each push to the configured branch
should start a new Render deployment.

### Optional password gate

Set both `KUBO_PASSWORD` and `KUBO_SESSION_SECRET` only when the workspace
should show an owner-login screen. Omit them for an open testing deployment.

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

