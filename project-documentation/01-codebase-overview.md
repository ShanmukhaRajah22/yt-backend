# 01 - Codebase Overview

## Repository shape

This repository is a REST backend for a YouTube/Twitter-style product. It does not contain a React, Vue, Angular, or server-rendered frontend. `public/` contains only `temp/.gitkeep`, and Express serves that directory statically.

| Area | Files | Responsibility |
|---|---|---|
| Entry/config | `src/index.js`, `src/app.js`, `src/constants.js`, `.env.sample`, `vercel.json` | Server startup, middleware, route mounting, DB name |
| Database | `src/db/dbConnect.js` | Mongoose connection |
| Models | `src/models/*.js` | Seven Mongoose collections |
| Routes | `src/routes/*.js` | `/api/v1` endpoint mapping and route middleware |
| Controllers | `src/controllers/*.js` | Request logic and MongoDB operations |
| Middleware | `auth.middleware.js`, `multer.middleware.js` | JWT verification and local uploads |
| Utilities | `asyncHandler.js`, `apiError.js`, `ApiResponse.js`, `cloudinary.js` | Error/response wrapping and Cloudinary |

All 35 JavaScript files under `src/` were inspected. Root files inspected: `package.json`, `package-lock.json`, `readme.md`, `.env.sample`, `.gitignore`, `.prettierrc`, `.prettierignore`, and `vercel.json`.

## Implemented modules

- User registration, login, logout, refresh, password change, account details and profile images
- Channel profile and watch history
- Video upload, listing, detail view, update, delete and publish toggling
- Tweet create, update, delete and list
- Comment create, update, delete and paginated list
- Video/comment/tweet likes
- Subscription toggle and lists
- Playlist CRUD and video membership
- Channel dashboard statistics and uploaded videos
- Health check

## Tech stack

`Node.js >=18`, ES modules, Express 4.18, Mongoose 8, MongoDB, JWT, bcrypt, Multer, Cloudinary, CORS, cookie-parser and morgan. `mongoose-aggregate-paginate-v2` supports video and comment pagination. No test framework or test scripts are configured.

## Runtime entry point

`src/index.js` loads dotenv, calls `connectToDB()`, and only starts Express after MongoDB connects. `src/app.js` creates the Express app and mounts nine route groups.

The app base URL is `/api/v1`:

```text
/api/v1/users
/api/v1/comment
/api/v1/likes
/api/v1/subscriptions
/api/v1/tweet
/api/v1/video
/api/v1/healthcheck
/api/v1/playlist
/api/v1/dashboard
```

## Important implementation observations

- MongoDB database name is fixed as `silvertube` in `src/constants.js`.
- The project has no application service layer. Controllers perform validation, Cloudinary operations and database operations directly.
- Most state is stored in MongoDB; media is stored on Cloudinary.
- JWT access and refresh tokens are stored/returned in cookies and, where relevant, in JSON responses.
- Some code uses aggregation pipelines for joins and dashboard metrics.
- There is no global error middleware. `asyncHandler` converts rejected controller promises into JSON responses.
- No repository migration framework, seed scripts or test suite exists.
