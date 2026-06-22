# Deployment

Three pieces: **DB on Neon**, **backend on Render**, **frontend on Vercel**.
Order matters — DB first, then backend (needs the DB url), then frontend (needs
the backend url).

## 1. Database — Neon

1. Create a project at https://neon.tech → you get a connection string like
   `postgres://user:pass@ep-xxx.neon.tech/neondb?sslmode=require`.
2. Seed it once from your machine (this drops + recreates the schema and inserts
   the two tenants and demo data):

   ```bash
   cd backend
   DATABASE_URL="<your-neon-url>" DATABASE_SSL=true node src/db/seed.js
   ```

   Re-run this any time you want to reset the demo to a clean state.

> The seed in `schema.sql` starts with `DROP TABLE` — it is destructive by
> design (a demo reset button). Do **not** wire it into the server start
> command, or every restart would wipe the data.

## 2. Backend — Render

Uses [`render.yaml`](render.yaml) (a Blueprint).

1. Render dashboard → **New > Blueprint** → pick this repo.
2. When prompted, fill the two `sync:false` values:
   - `DATABASE_URL` → your Neon connection string (keep `?sslmode=require`).
   - `CORS_ORIGIN` → your Vercel URL (you'll have it after step 3; you can set a
     placeholder now and update it after).
   - `JWT_SECRET` is auto-generated; `DATABASE_SSL=true` is already set.
3. Deploy. Note the service URL, e.g. `https://saas-demo-backend.onrender.com`.
   Check `…/health` returns `{"ok":true}`.

## 3. Frontend — Vercel

Uses [`frontend/vercel.json`](frontend/vercel.json) (Vite + SPA rewrite so the
`/t/:tenant/...` routes resolve).

1. Vercel → **Add New > Project** → import this repo.
2. Set **Root Directory** to `frontend`.
3. Add an environment variable:
   - `VITE_API_URL` → your Render backend URL (from step 2).
4. Deploy. Then go back to Render and set `CORS_ORIGIN` to this Vercel URL, and
   redeploy the backend.

## 4. Verify

- Visit `https://<your-vercel-app>/t/clinic-a/login`, sign in (creds prefilled).
- Browser console isolation check still works against the live backend:

  ```js
  const { token } = JSON.parse(localStorage.getItem('saas-demo-auth'));
  await fetch('<render-url>/api/appointments/4', {
    headers: { Authorization: 'Bearer ' + token },
  }).then(r => r.status); // → 403
  ```

## Notes

- Render's free tier sleeps after inactivity; the first request after idle takes
  ~30s to wake. Fine for a portfolio demo; mention it if showing live.
- Everything is also runnable locally with one command: `docker compose up
  --build` (see [README](README.md)).
