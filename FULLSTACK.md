# Fullstack setup

## Demo submission

- Website: https://modern-furniture-delta.vercel.app
- Admin dashboard: https://modern-furniture-delta.vercel.app/admin
- Admin email: `admin@modernfurniture.vn`
- Admin password: `Vuvantrong2006`

## Local development

1. Copy `.env.example` to `.env` and provide the Supabase URLs.
2. Set `JWT_SECRET` to a long random value.
3. Run `npm install`.
4. Run `npm run db:push` and `npm run db:seed` for a new database.
5. Run `npm run dev`.

The website runs on port 3000 and proxies `/api` to the API on port 3001.

## Create an administrator

Register normally on the website, then run:

```bash
npm run admin:promote -- email@example.com
```

Sign out and sign in again to refresh the role stored in the session cookie. The
admin dashboard is available at `/admin`.

## Vercel environment variables

- `DATABASE_URL`: Supabase transaction pooler URL (port 6543).
- `DIRECT_URL`: Supabase session pooler URL (port 5432).
- `JWT_SECRET`: a unique random secret, at least 32 characters.
- `APP_URL`: the final HTTPS Vercel domain, without a trailing slash.
- `NODE_ENV`: `production`.

Never commit `.env`. The repository contains only `.env.example`.
