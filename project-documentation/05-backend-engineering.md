# 05 - Backend Engineering

## Authentication

### Implemented

- bcrypt pre-save hashing at cost 10
- bcrypt password comparison
- access and refresh JWT methods on `User`
- access JWT verification in `verifyJWT`
- HTTP-only/secure/SameSite cookies
- bearer token fallback
- refresh-token database rotation
- owner checks in mutation controllers
- logout refresh-token removal

### Missing or weak

- No refresh JWT signature/expiry verification
- No access-token revocation/denylist
- No role or admin system
- No password reset flow despite README claiming it
- No password strength or email-format validation
- No refresh-token rotation reuse detection
- Login/profile projections may expose sensitive fields
- `req.cookies.accessToken` and `Authorization` are used; no CSRF protection is explicitly implemented

`verifyJWT` loads a user but uses `.select("******")`, so the intent to hide password/refresh token is not implemented reliably. All protected routes depend on this middleware but many route groups also rely on controllers for data ownership.

## Database consistency

No Mongoose transactions or MongoDB sessions are used anywhere. Existing operations are sequential and can partially complete. Unique indexes are limited to:

- User `username`
- User `email`
- User `username`/`fullName` also have indexes

No unique compound indexes exist for:

- subscription subscriber+channel
- like likedBy+target
- perhaps username is already unique

No idempotency key mechanism exists. Repeated requests can duplicate subscriptions or likes if concurrent.

## Concurrency

### Likes/subscriptions

Both toggle operations use read-then-write. Two simultaneous requests can both read “not existing,” then both create. Two “existing” requests can each delete the same or one delete and the other create, depending on timing.

### Playlist video membership

The `$addToSet` and `$pull` operations are atomic on the document, but the preceding owner check is flawed.

### Video views/watch history

`$inc` and `$addToSet` are atomic and safe from lost increments. Each page/request, however, counts a view.

### Publish/delete/update

Owner check is separate from update. It does not change if the owner ID remains unchanged, but there is still a read-then-write race only for other fields. No version control exists.

## No booking system

There is no booking, payment or reservation model. Therefore no double-booking protection exists because the feature is absent. This project should not claim a booking system.

## Security

### Actual controls

- JWT and bcrypt
- ObjectId validation on several route parameters
- owner checks on tweets/comments/videos/playlists
- CORS allowlist variable
- HTTP-only secure cookies
- Multer local upload
- Mongoose ObjectIds and schema casting

### Risks

- CORS origin comes from `CORS_ORIGIN`; `.env.sample` permits `*` even with credentials, which is unsafe in browsers.
- No rate limiting or brute-force protection.
- No helmet, CSRF tokens or request-size restrictions beyond Express 50MB.
- No MIME/file signature validation: Multer stores by extension and Cloudinary accepts resource type auto.
- Public status filtering exists for video listing, but `getVideoById` does not check `isPublished`, so any authenticated request can read unpublished video URL data.
- The playlist add/remove owner check is likely incorrect.
- Comment delete cleanup can delete only current user's matching likes, not all comment likes.
- Tweet delete does not delete associated Like documents.
- Comment update/delete use no `isValidObjectId` checks.
- Subscription and playlist IDs are sometimes not validated in all routes.
- Aggregation `sortBy` is a dynamic field name and should be allowlisted.
- Cloudinary public IDs can be deleted, but database cleanup is not transactional.
- `morgan("dev")` may log bearer/request details in server logs depending on configuration.
- No global schema-level validation for content lengths.
- `refreshAccessToken` does not verify JWT issuer/audience or signature.
- Registration only checks `field?.trim() === ""`; missing fields can cause `.trim` on undefined? Optional chaining only on field then trim, `field?.trim() === ""` returns false for undefined, then create schema throws and async handler maps it to 500 rather than 400.

## Error handling

`asyncHandler` catches synchronous/asynchronous errors and responds with statusCode/message. It does not call `next()`, preserve `ApiError.errors`, or implement a global logger. Cloudinary upload returns an error object in one catch path and does not necessarily throw. `deleteOnCloudinary` places `console.log` after `return`, so the log is unreachable.

## Performance

No Redis cache, CDN configuration beyond Cloudinary URLs, database read replica, or query result cache. Aggregate pagination uses plugin for videos/comments. No pagination for tweets, subscriptions or playlists. Multiple aggregation lookups do in-memory work and can be expensive. Missing indexes are the main bottleneck.
