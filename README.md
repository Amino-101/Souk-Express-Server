# Souk Express: marketplace builder (API)

REST API behind [Souk Express](https://github.com/Amino-101/Souk-Express-Client), a no code marketplace builder. It handles accounts, marketplace settings, categories, a configurable listing blueprint and listings with S3 image uploads.

![Node.js](https://img.shields.io/badge/Node.js-339933?logo=nodedotjs&logoColor=white)
![Express](https://img.shields.io/badge/Express_5-000000?logo=express&logoColor=white)
![MongoDB](https://img.shields.io/badge/MongoDB-47A248?logo=mongodb&logoColor=white)
![AWS S3](https://img.shields.io/badge/AWS_S3-569A31?logo=amazons3&logoColor=white)
![JWT](https://img.shields.io/badge/JWT-000000?logo=jsonwebtokens&logoColor=white)

## Highlights

- **Layered architecture**: routes, controllers, services and Mongoose models, one set per domain
- **Auth**: bcrypt hashed passwords, short lived access tokens (1h) and refresh tokens (7d)
- **Listing blueprint**: each marketplace decides which standard fields are hidden and adds typed custom fields (per product or per variant); its defaults are applied to every listing
- **Listings**: discounts with date windows, availability, visibility, categories, plus bulk endpoints
- **Images**: the client uploads straight to S3 with presigned POSTs, so files never pass through the API; content type, size and expiry are configurable
- **Hardening**: Helmet, CORS allowlist, gzip compression, request logging in dev, graceful shutdown and a health check

## API overview

| Prefix | Endpoints |
|---|---|
| `/auth` | `POST /signup`, `POST /login`, `POST /token` (refresh), `GET /me`, `DELETE /logout` |
| `/general-settings` | Marketplace name, language (ar, en, fr), currency, working days and hours, location, mailing identity |
| `/categories` | CRUD |
| `/listings` | CRUD, `POST /bulk/availability`, `/bulk/visibility`, `/bulk/categories`, `/bulk/delete`, `POST /images/presign` |
| `/listings/blueprint` | Get, replace, reset, `GET /effective`, `PATCH /hidden`, `POST /custom-fields` |

## Getting started

Requires Node.js 20+ and a MongoDB instance (local or Atlas).

```bash
npm install
cp .env.example .env     # then fill in the values
npm run dev              # http://localhost:3000
```

### Environment variables

| Variable | Required | Purpose |
|---|---|---|
| `MONGO_URI` | yes | MongoDB connection string |
| `ACCESS_TOKEN_SECRET` | yes | Signs access tokens |
| `REFRESH_TOKEN_SECRET` | yes | Signs refresh tokens |
| `PORT` | no | Defaults to `3000` |
| `CLIENT_ORIGIN` | no | Comma separated CORS allowlist, defaults to `http://localhost:5173` |
| `S3_BUCKET`, `S3_REGION`, `S3_PUBLIC_URL_BASE` | for uploads | Target bucket for listing images |
| `S3_ALLOWED_CT`, `S3_MAX_BYTES`, `S3_PRESIGN_EXPIRES` | no | Upload limits |
| `LISTING_MAX_IMAGES` | no | Defaults to `10` |

AWS credentials come from the standard AWS SDK chain (environment, profile or role).

## Project structure

```
server.js        app setup, middleware, Mongo connection, shutdown
routes/          one router per domain
controllers/     HTTP layer: parse, call service, respond
services/        business logic
models/          Mongoose schemas (User, Category, Listing, ListingBlueprint)
middlewares/     JWT authentication
utils/           shared helpers
```

## Status

Personal project, work in progress.
