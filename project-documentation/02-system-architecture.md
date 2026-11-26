# 02 - System Architecture

## High-level architecture

```mermaid
flowchart LR
    C[HTTP client / API consumer] --> E[Express app]
    E --> MW[CORS, JSON, URL encoding, cookies, morgan]
    MW --> R[Route modules]
    R --> A[JWT / Multer middleware]
    A --> CT[Controllers]
    CT --> M[Mongoose models]
    M --> DB[(MongoDB silvertube)]
    CT --> CL[Cloudinary]
    CL --> T[Public/temp local upload staging]
```

The current repository exposes an API, not a complete web application. A caller first makes an HTTP request to Express. Middleware parses the body/cookies and authenticates when the route requires it. Controllers call Mongoose and/or Cloudinary. MongoDB is the source of user, video, social and playlist data.

## Frontend architecture

There is no frontend source in this repository. `app.use(express.static("public"))` exposes files in `public/`; currently the only file is a `.gitkeep`. API clients may use JSON plus multipart/form-data. The routes return `ApiResponse` or `ApiError`-style JSON objects.

## Backend architecture

The backend follows route -> middleware -> controller -> Mongoose model, with no separate service/repository layer.

```text
src/routes/*.routes.js
    ↓
src/middlewares/*.js
    ↓
src/controllers/*.controller.js
    ↓
src/models/*.model.js
    ↓
MongoDB
```

Controllers contain business logic and database queries. Aggregation pipelines replace joins that would otherwise be implemented through services or separate lookup code.

## Database architecture

MongoDB database: `silvertube`

Collections:

- `users`
- `videos`
- `tweets`
- `comments`
- `likes`
- `subscriptions`
- `playlists`

Relationships are mostly normalized ObjectId references. `watchHistory` is embedded as an array of referenced video ObjectIds. Playlist videos are embedded as an array of referenced ObjectIds. Cloudinary metadata is embedded into user and video documents.

## External services

`Cloudinary` receives avatar, cover image, thumbnail and video uploads. Files are initially received by Multer under `public/temp`, uploaded with `resource_type: "auto"`, and then removed locally. MongoDB Atlas or a MongoDB-compatible connection is required through `MONGODB_URL`.

## Authentication

Two JWT secrets are used:

- access token: `_id`, `email`, `username`, `fullName`, signed with `ACCESS_TOKEN_SECRET`
- refresh token: `_id`, signed with `REFRESH_TOKEN_SECRET`

The access token can come from `accessToken` cookies or `Authorization: Bearer <token>`. It is verified, and the corresponding user is loaded into `req.user`. Refresh tokens are stored in the user document and also sent to clients. Cookies are HTTP-only, secure and `SameSite=None`.

## API communication

JSON and form-encoded data are accepted with a 50 MB limit. Upload routes use Multer multipart fields. API responses use:

```json
{"statusCode":200,"data":{},"message":"Success","success":true}
```

Errors use `{"success":false,"error":"message"}`. There is no consistent pagination envelope across aggregates, because the aggregate-paginate plugin does add a page metadata object for video/comments.

## State management

Server state is stateless apart from MongoDB. Refresh tokens are stored server-side on users. No in-memory session store or Redis cache exists. The only local state is temporary files under `public/temp`.

## Deployment architecture

The normal process is `node src/index.js` or `npm run dev`. `vercel.json` says the deployment entry is `./index.js`, but no root `index.js` exists. The actual entry is `src/index.js`. `dotenv.config({ path: '/env' })` is also suspicious: it may attempt an absolute `/env` file instead of the repository `.env`.

On Vercel, the configuration and dotenv entry must be corrected for a serverless deployment. Local execution should use the root `.env`, typically by changing startup to `dotenv.config()`.

## Request lifecycle

```mermaid
sequenceDiagram
    participant C as Client
    participant E as Express
    participant M as Middleware
    participant Ctrl as Controller
    participant DB as MongoDB
    participant Cloud as Cloudinary

    C->>E: HTTP request
    E->>M: CORS / body / cookie / auth / multer
    M->>Ctrl: req, res, next
    Ctrl->>DB: Mongoose operation or aggregate
    opt File upload
        Ctrl->>Cloud: Upload local file
        Cloud-->>Ctrl: URL/public_id/duration
    end
    DB-->>Ctrl: Document/result
    Ctrl-->>C: ApiResponse or ApiError JSON
```
