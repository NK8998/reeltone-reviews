# ReelTone Reviews

This repository contains the ReelTone Reviews Next.js frontend. Its API is served by [ReelTone Server](../reeltone-server/README.md). The workspace [Compose stack](../reeltone-util/README.md) runs the backend and this frontend together.

## Frontend setup

```sh
npm ci
cp .env.example .env.local
npm run dev -- --port 3101
```

For a backend on the same host, use `REVIEWS_BACKEND_URL=http://127.0.0.1:3000/reviews`. Compose sets the equivalent internal URL automatically.

Build the production image from the repository root with `docker build .`.

## ReelTone Auth

Start the Auth service at `http://localhost:3000`. Register a confidential client in its `OIDC_CLIENTS` configuration with these values.

| Client setting | Local value |
| --- | --- |
| `client_id` | `reviews-local` |
| `client_name` | `ReelTone Reviews` |
| `client_uri` | `http://localhost:3101` |
| `redirect_uris` | `["http://localhost:3101/api/reeltone/auth/callback"]` |
| `token_endpoint_auth_method` | `client_secret_basic` |
| `client_secret` | Generate with `openssl rand -hex 32` |

Set the matching `REVIEWS_OIDC_CLIENT_ID` and `REVIEWS_OIDC_CLIENT_SECRET` in the frontend `.env.local`. Generate a separate `REVIEWS_SESSION_SECRET` using the same command. Set `TMDB_API_KEY` in `../reeltone-server/reviews/.env` for movie data. Local sign-in and community pages also work without it.

For Vercel production, use the deployed Reviews origin for `REVIEWS_ORIGIN` and `NEXT_PUBLIC_SITE_URL`. Set `REVIEWS_AUTH_ISSUER=https://server.reeltone.online` and `REVIEWS_BACKEND_URL=https://server.reeltone.online/reviews`. Match `REVIEWS_OIDC_CLIENT_ID` and `REVIEWS_OIDC_CLIENT_SECRET` to the server's client registration. Set the separate `REVIEWS_SESSION_SECRET` in the Vercel project. The callback runs in Next.js and authenticated Reviews API requests use the access token issued by ReelTone Auth.
