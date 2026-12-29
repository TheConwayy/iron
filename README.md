# Iron

A personal workout tracker built around a 3-day rotating split (Day A → B → C).
Edit what's on each day from the **Plan** page — no code changes needed. Log sets/reps/weight per
session, see which day of the rotation is next, and
view progress charts — all mobile-friendly.

Built with SvelteKit + Chart.js, data stored in [Turso](https://turso.tech)
(hosted LibSQL/SQLite), deployed to Netlify.

## Local development

Dependencies are already installed. Local dev uses a real local SQLite file
(`local.db`) — no Turso account needed to develop.

```sh
npm run db:setup   # creates local.db and seeds the 18 plan exercises (idempotent)
npm run dev        # start the dev server
```

With Google unset, the sign-in page shows a **Continue locally** button. Leave the email blank for
the admin, or type an invited address to try a member. Deployed builds don't have it.

Visit the printed local URL (defaults to http://localhost:5173).

If you ever want to reset local data, delete `local.db` (and its `-shm`/`-wal`
files) and re-run `npm run db:setup`.

## Deploying to Netlify with Turso

Netlify has no persistent server filesystem, so production uses a real hosted
Turso database instead of a local file — same `@libsql/client` code path, just a
different connection URL via environment variables.

1. **Create a Turso database** (free tier is plenty for one user):

   ```sh
   npm install -g turso-cli   # or: curl -sSfL https://get.tur.so/install.sh | bash
   turso auth login
   turso db create gym-tracker
   turso db show gym-tracker --url        # -> TURSO_DATABASE_URL
   turso db tokens create gym-tracker      # -> TURSO_AUTH_TOKEN
   ```

2. **Seed the production schema** by running the setup script against Turso
   instead of the local file:

   ```sh
   TURSO_DATABASE_URL="libsql://..." TURSO_AUTH_TOKEN="..." npm run db:setup
   ```

3. **Deploy to Netlify:**
   - Connect this repo in the Netlify dashboard (or `netlify init` via the CLI).
     `netlify.toml` already sets the build command (`npm run build`) and publish
     directory (`build`) for `@sveltejs/adapter-netlify`.
   - In Site configuration → Environment variables, add `TURSO_DATABASE_URL` and
     `TURSO_AUTH_TOKEN` with the same values from step 1.
   - Add the three Google variables from [Sign-in](#sign-in) too. Nobody can get in without them.
   - Trigger a deploy.

Copy `.env.example` to `.env` if you want your local dev environment to also
point at the Turso database instead of `local.db` (e.g. to test against
production-like data).

## Sign-in

Google, invite only, same setup as Till, Fuel and Keep.

1. In [Google Cloud console](https://console.cloud.google.com/auth/overview), open the project the
   other trackers use, then **Clients** and its web client (or make a new **Web application** one).
   Under **Authorized redirect URIs** add exactly:

   ```
   https://<your-iron-site>/auth/callback
   ```

2. In Netlify, add `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET` from that client, and
   `ADMIN_EMAIL`, the Google address you sign in with. Then trigger a deploy.
3. Sign in, open **Settings** (top right), and invite people by their exact Google email. Iron
   doesn't send email, so send them the link yourself.

The `ADMIN_EMAIL` account is the only admin. Invited people can use everything except Settings, and
everyone shares one plan and one workout log. Removing someone signs them out everywhere and keeps
the workouts. Sign-ins last 90 days and renew with use.

If Google shows `redirect_uri_mismatch`, the address in step 1 doesn't match the site exactly.

## Project structure

- `src/lib/server/db/` — schema, libsql client, exercise seed data
- `src/lib/server/stats.ts` / `mutations.ts` — all DB queries and writes
- `src/lib/server/db/migrate.ts` — upgrades existing databases; runs automatically on the
  first request after a deploy, and from `npm run db:setup`
- `src/lib/server/auth.ts` / `src/hooks.server.ts` — Google sign-in
- `src/lib/rotation.ts` — Day A → B → C rotation logic (derived from last session)
- `src/routes/` — `/` dashboard, `/log` session logging, `/plan` day and
  exercise editor, `/history` past sessions, `/progress` charts
- `scripts/setup-db.ts` — creates tables and seeds exercises (`npm run db:setup`)

## Other commands

```sh
npm run build     # production build (also validates the Netlify adapter output)
npm run preview   # preview the production build locally
npm run check     # type-check with svelte-check
```
