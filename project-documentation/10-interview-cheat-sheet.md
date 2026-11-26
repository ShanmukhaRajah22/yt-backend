# 10 - Interview Cheat Sheet

## 30-second introduction

This is a Node.js and Express REST backend for a YouTube/Twitter-style platform. It uses MongoDB and Mongoose for users, videos, comments, tweets, likes, subscriptions and playlists. JWTs authenticate protected operations, bcrypt hashes passwords, Multer receives media uploads, and Cloudinary stores images/videos. There is no frontend source in this repository.

## 2-minute explanation

Start with `src/app.js`: it configures CORS, JSON/form parsing, static files, cookies and morgan, then mounts route modules under `/api/v1`. Requests go through route-specific JWT or Multer middleware into controllers. Controllers use Mongoose models and MongoDB aggregations. Media is staged in `public/temp`, uploaded to Cloudinary and removed locally.

The database is `silvertube`. Its core models are User, Video, Tweet, Comment, Like, Subscription and Playlist. Users own media and social records. Likes and subscriptions are join-style collections. Watch history and playlist videos are arrays of referenced ObjectIds. Video/comments use aggregate pagination. Channel profiles and dashboard metrics use MongoDB aggregation lookups.

Authentication uses access and refresh JWTs. Access tokens come from cookies or bearer headers. Refresh tokens are stored on users and rotated. Passwords use bcrypt cost 10.

Honest weaknesses: no transactions, no unique compound indexes for toggles, no rate limiting, no test suite, an incomplete refresh verification flow, and deployment/dotenv mistakes.

## Complete tech stack

- Node.js >=18, ES modules
- Express 4
- MongoDB/Mongoose 8
- JWT and bcrypt
- Multer
- Cloudinary
- CORS/cookie-parser/morgan
- mongoose-aggregate-paginate-v2
- Vercel-style hosting configuration

## Architecture

Client -> Express middleware -> route -> JWT/Multer -> controller -> Mongoose/Cloudinary -> MongoDB/Cloudinary. No service/repository layer.

## Database design

Seven collections. Embedded Cloudinary metadata and arrays. ObjectId references for owners and relations. Watch history and playlist videos are arrays of Video references. Likes are polymorphic; subscriptions are User-to-User. Unique indexes only exist clearly for user identity fields.

## Five important implementations

1. `registerUser`: multipart avatar/cover upload, Cloudinary, bcrypt pre-save.
2. `verifyJWT`: access JWT verification and user lookup.
3. `getVideoById`: aggregation for media/likes/subscriptions, view increment and watch history.
4. `toggleVideoLike` / `toggleSubscription`: find then delete/create toggle pattern.
5. `getChannelStats`: MongoDB aggregations for subscribers/views/likes/videos.

## Most technically challenging feature

Video retrieval plus subscription/like metadata: `getVideoById` uses nested aggregation lookups and computes counts and booleans, followed by `$inc` and `$addToSet`. An interviewer may challenge it on indexing, view deduplication and transactional consistency.

## Security mechanisms

JWT bearer/cookie authentication, bcrypt password hashes, HTTP-only/secure/SameSite cookies, ObjectId validation, and owner checks.

## Current performance mechanisms

Aggregate pagination for videos/comments, MongoDB indexes on a few user fields, `$inc` for atomic view updates and `$addToSet` for watch history/playlist membership.

## Known limitations

- No transaction or outbox
- No unique toggle constraints
- No refresh JWT verification
- No rate limiting
- No test suite
- No Redis/cache
- Missing file validation
- Dynamic sort fields
- Incomplete deployment configuration
- No frontend source

## Future improvements

1. Add validation library and centralized error middleware.
2. Correct auth projection, refresh verification and rotation.
3. Compound unique indexes and atomic toggle operations.
4. Add transactions/jobs for database/external-service consistency.
5. Add pagination and indexes across all hot collections.
6. Add unpublished owner authorization.
7. Fix Cloudinary cleanup and registration partial failures.
8. Add rate limiting and security headers.
9. Add tests and CI.
10. Repair Vercel/dotenv startup.

## Ten questions you must answer

1. How does login become an authenticated request?
2. What happens if the access token is expired?
3. How are passwords protected?
4. How does logout work and what remains valid?
5. How would you prevent duplicate likes/subscriptions?
6. Why is MongoDB suitable here, and what are the trade-offs?
7. How does video detail update views and watch history?
8. What is the database relationship for subscriptions and likes?
9. What happens if Cloudinary succeeds but MongoDB fails?
10. What would break or become slow at 100,000 users?
