# NMirai

The NMirai website: course pages, a registration form, a contact form, and an admin area at `/admin`.
Built with Next.js and Postgres, to run on Vercel.

## Put it on Vercel

1. [Import this repository](https://vercel.com/new) in Vercel. Leave the build settings as they are.
2. Before you press Deploy, add two environment variables:
   - `ADMIN_PASSWORD`: the password for `/admin`, at least 12 characters.
   - `SESSION_SECRET`: at least 32 random characters. `openssl rand -base64 32` makes one.
3. Deploy. The website works now, but the forms and admin need a database.
4. In the project's **Storage** tab, create a Neon Postgres database and connect it to **Production**. This sets `DATABASE_URL`.
5. In **Deployments**, redeploy the latest one. The build creates the tables and loads the current courses and student voices.
6. Open `/admin` on the site and log in.
7. In **Settings > Domains**, add `www.nmirai.com` when you're ready to move from Google Sites.

If Preview is connected to the same database, test forms on a preview will save into the real one.

## What admin does

- **Registrations**: search, filter, set a status, keep notes, delete, and download for Excel.
- **Messages**: read what comes through the contact form and mark it done.
- **Courses**: add, hide and delete courses, change fees, days, times, dates, books and teachers, and open or close registration.
- **Student voices**: add, edit, hide, delete, and choose which show on the homepage.

Changing `ADMIN_PASSWORD` and redeploying logs everyone out.

## Work on it locally

Needs Node 22.18 or later and a Postgres database.

```sh
npm install
cp .env.example .env.local   # then fill it in
set -a; . ./.env.local; set +a
npm run migrate
npm run dev
```

`npm test` runs the unit tests and `npm run typecheck` checks the types.

- `content/` is the starting content. It is loaded once into a new database, and shown when there is no database. After that, edit in admin.
- `db/` holds the migrations. Add a new numbered `.sql` file to change the tables. Every build applies the new ones.
- The WhatsApp number is in `lib/site.ts`.
