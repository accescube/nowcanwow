# Now Can Wow

A public site for India where anyone can post a street problem in three steps:

- **Now**: the real photo of the damage today
- **Can**: an AI image of how it could look fixed
- **Wow**: the real photo after it's repaired

## Stack

Cloudflare Pages + Pages Functions, D1 (posts) and KV (photos). Bindings are in `wrangler.toml`.

```
public/index.html          the site
functions/api/posts.js     GET list, POST new spot (multipart)
functions/api/posts/[id].js POST add Can/Wow photo, DELETE (admin)
functions/img/[key].js     serves photos from KV
lib/api.js                 shared helpers
schema.sql                 D1 table
```

## Deploy

Connected to Cloudflare Pages from this repo. Framework preset: None, build command: empty, output directory: `public`.

## Moderation

Add an encrypted variable `ADMIN_KEY` in Pages > Settings > Variables and Secrets, then hide a post with:

```
curl -X DELETE https://<site>/api/posts/<id> -H "x-admin-key: <ADMIN_KEY>"
```

## Local dev

```
npx wrangler pages dev
npx wrangler d1 execute nowcanwow --local --file schema.sql
```
