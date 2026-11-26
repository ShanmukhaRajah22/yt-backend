# 07 - Technical Interview Questions

For each question, say what is implemented from the actual code. Do not invent service layers or features that do not exist.

## 1. Basic architecture

**Q1: What architecture does this project use?**  
A: Monolithic Express REST API with route, middleware, controller and Mongoose model layers. `src/app.js` mounts routes and `src/controllers` performs database logic.  
Files: `src/app.js`, `src/controllers/`, `src/models/`.  
Follow-up: Would you introduce a service layer? Only if testability/domain complexity justified it.

**Q2: Does the repository include a frontend?**  
A: No application frontend; `public/` is only static support.  
Files: `src/app.js`, `public/`.

**Q3: How does startup work?**  
A: `index.js` configures dotenv, connects MongoDB, then listens.  
Follow-up: What happens when MongoDB is unavailable? `process.exit(1)` is called in `connectToDB`.

**Q4: What database and database name are used?**  
A: MongoDB via Mongoose, database `silvertube`.  
File: `src/constants.js`, `src/db/dbConnect.js`.

**Q5: How are routes organized?**  
A: Nine route modules mounted under `/api/v1`.  
File: `src/app.js`.

**Q6: How are JSON responses standardized?**  
A: `ApiResponse` for success, `ApiError` plus `asyncHandler` for errors.  
Follow-up: Is it fully consistent? No.

**Q7: Is there a service layer?**  
A: No. Controllers directly perform validation, MongoDB operations and Cloudinary calls.

**Q8: What is the Node.js runtime requirement?**  
A: Node >=18.

**Q9: Where can temporary uploads be found?**  
A: `public/temp`, configured by Multer.

**Q10: Is this server stateless?**  
A: HTTP requests are stateless, but refresh tokens persist in MongoDB.

## 2. Frontend

**Q11: What form data types does the API accept?**  
A: JSON, URL encoded and multipart. Limits are 50 MB.

**Q12: How would a browser receive cookies?**  
A: CORS credentials and `SameSite=None`, `secure:true`, `httpOnly:true`.

**Q13: Why is `CORS_ORIGIN=*` dangerous?**  
A: Credentials and broad origins are not a sound browser security pattern.

**Q14: How do clients upload files?**  
A: Multipart fields through Multer, then Cloudinary.

**Q15: Does the backend return signed Cloudinary URLs?**  
A: No, it stores normal `secure_url`/`url` values.

## 3. Backend

**Q16: How does `asyncHandler` work?**  
A: It wraps an async controller and catches rejected promises, then sends status/message JSON.

**Q17: What happens to unexpected errors?**  
A: `asyncHandler` defaults to status 500.

**Q18: How are owner-only operations enforced?**  
A: Controller loads the entity, compares `owner.toString()` with `req.user._id.toString()`.

**Q19: What operations do ownership checks cover?**  
A: Video, tweet, comment and playlist mutations.

**Q20: Which delete is the riskiest?**  
A: Video delete: it removes DB media metadata before external Cloudinary cleanup and then deletes likes/comments separately.

**Q21: How is a view count updated?**  
A: `$inc`; it increments once per `getVideoById` request.

**Q22: How is watch history de-duplicated?**  
A: `$addToSet` on the user document.

**Q23: Does video search use MongoDB text search?**  
A: It uses Atlas `$search` stage `search-videos` on title and description.

**Q24: What if the search index is missing?**  
A: Search aggregation fails rather than falling back to regex.

**Q25: Is there pagination everywhere?**  
A: Only videos and comments use aggregate pagination.

## 4. Database

**Q26: List the collections.**  
A: users, videos, tweets, comments, likes, subscriptions, playlists.

**Q27: Why embed watch history?**  
A: It provides a direct array of video references and `$addToSet` deduplication.

**Q28: Why is Like polymorphic?**  
A: Its schema has optional video/comment/tweet references and a likedBy reference.

**Q29: What is wrong with the video default fields?**  
A: `views` and `isPublished` use `defaultValue`, which is not the Mongoose `default` option.

**Q30: What indexes are missing?**  
A: Foreign-key and compound indexes for likes/subscriptions and owner fields.

**Q31: Which query can become an N+1 style problem?**  
A: Per-record lookups in subscription/video/comment/tweet aggregations can be expensive.

**Q32: Are there transactions?**  
A: No.

**Q33: Are MongoDB relations normalized or embedded?**  
A: Mostly normalized by ObjectId; Cloudinary metadata and watchHistory/playlist arrays are embedded.

**Q34: What happens if Cloudinary upload succeeds but DB create fails?**  
A: An orphan Cloudinary asset remains.

**Q35: What happens if DB delete succeeds but Cloudinary delete fails?**  
A: MongoDB reference is gone but assets remain.

## 5. Authentication

**Q36: How are passwords stored?**  
A: bcrypt hash with cost 10 in the pre-save hook.

**Q37: How are access tokens created?**  
A: JWT payload from user fields and `ACCESS_TOKEN_SECRET`, expiry from env.

**Q38: How does verifyJWT obtain the user?**  
A: Decodes `_id`, calls `User.findById`, rejects if missing.

**Q39: Can a logged-out access token be reused?**  
A: Yes, until JWT expiry; logout only unsets refreshToken and clears cookies.

**Q40: Does refresh endpoint verify JWT signature?**  
A: No. It finds exact stored refreshToken.

**Q41: Is refresh rotation implemented?**  
A: It overwrites the stored token and returns a new pair, but there is no reuse detection.

**Q42: What is wrong with logged-in user projection?**  
A: `.select("******")` is not a reliable password/refreshToken exclusion.

**Q43: Does the app use roles?**  
A: No role field or role middleware exists.

**Q44: What is a difficult authorization scenario?**  
A: An authenticated user may call an update route for another owner's entity, but controllers compare owner IDs.

**Q45: What should be fixed first in auth?**  
A: Remove sensitive fields with explicit projections, verify refresh JWTs, add token rotation/jTI, rate limiting and logout denylisting.

## 6. API design

**Q46: Which methods are safe and idempotent?**  
A: GET and normally owner updates/deletes. Like/subscription toggles are intended to be toggles but are not fully atomic.

**Q47: Is repeated registration idempotent?**  
A: No; duplicate username/email should be rejected through app and unique index.

**Q48: Is repeated video delete idempotent?**  
A: The second attempt returns 404.

**Q49: Is repeated like toggle idempotent?**  
A: The final state is intended to be toggled, but concurrent duplicates can break it.

**Q50: What is the error format?**  
A: `{"success":false,"error":"message"}`.

**Q51: Why may missing fields become 500?**  
A: `asyncHandler` catches Mongoose validation and currently has no validation-specific mapping.

**Q52: Which route accepts no auth?**  
A: Health and public video list. Password refresh does not currently use verifyJWT.

**Q53: Can unauthenticated users view an unpublished video?**  
A: `getAllVideos` hides it, but authenticated detail route does not check publish state.

## 7. Security

**Q54: What protects password data?**  
A: bcrypt and projection attempts, though no projection is guaranteed in every endpoint.

**Q55: What prevents NoSQL injection?**  
A: Mongoose schemas/casting and ObjectId validation. No explicit sanitization library exists.

**Q56: Is XSS protected against?**  
A: Stored text is returned in JSON, but no HTML sanitization is performed. API consumers must render safely.

**Q57: Is file upload type verified?**  
A: No MIME signature or allowlist is configured; only storage destination/filename exists.

**Q58: Is rate limiting present?**  
A: No.

**Q59: Is CSRF protection present?**  
A: No. HTTP-only/SameSite=None cookies create CSRF concerns for browser calls.

**Q60: What environment variables are needed?**  
A: MongoDB URL, CORS origin, JWT secrets/expiry and Cloudinary credentials.

## 8. Performance

**Q61: What is cached?**  
A: Nothing application-level.

**Q62: What is paginated?**  
A: Videos and comments.

**Q63: Which request is expensive at scale?**  
A: User channel profile and subscription lists use unindexed aggregations and lookups.

**Q64: How would you improve video listing?**  
A: Compound indexes on `{isPublished,createdAt}`, owner index, sort field indexes and a dedicated search service/index.

**Q65: What would grow unbounded?**  
A: Likes, comments, watch history, playlist arrays and Cloudinary assets.

**Q66: Why might dashboard count be slow?**  
A: It scans all owner videos and looks up every like.

**Q67: Why are view updates risky at scale?**  
A: Each detail request writes one MongoDB document; hot videos become write hotspots.

## 9. Concurrency

**Q68: What happens if two users like the same target simultaneously?**  
A: For different users, duplicate records are prevented neither in schema nor application. The read-check-create pattern is non-atomic.

**Q69: What happens if two users subscribe concurrently?**  
A: The read-check-create pattern can create duplicates only for the same subscriber/channel pair.

**Q70: What happens if a user toggles like twice concurrently?**  
A: Result is timing-dependent: delete/create interleaving can leave incorrect final state.

**Q71: How would you make toggles safe?**  
A: Unique compound index, `findOneAndDelete` or atomic upsert/delete transaction/`$pull` patterns.

**Q72: What happens if MongoDB goes down during video upload?**  
A: Cloudinary asset may already exist; DB create fails and the orphan may remain.

**Q73: What happens if MongoDB goes down during view increment?**  
A: Watch update and view increments can partially fail after the page aggregate succeeds.

**Q74: Does `$inc` prevent lost update?**  
A: Yes for document-level increments, unlike read-modify-write.

**Q75: Does `$addToSet` prevent duplicate watch-history entries?**  
A: Yes, if the ObjectId array contains the target and update succeeds.

## 10. Scalability

**Q76: How would you scale stateless API servers?**  
A: Multiple instances behind a load balancer with MongoDB as shared state and externalized upload state.

**Q77: What should be cached?**  
A: Public channel profile, video metadata and dashboard results, invalidated on mutations.

**Q78: What would break at 100,000 users?**  
A: Missing indexes, collection scans, aggregation lookups and repeated view writes.

**Q79: How would you handle Cloudinary media failures?**  
A: Job queue, retry policy, durable upload status and cleanup worker.

**Q80: How would you partition or archive watch history?**  
A: A bounded/capped history or separate events collection with TTL/indexes.

**Q81: How would you handle 100,000 likes?**  
A: Counter caches or denormalized counts plus per-user Like relation and compound index.

**Q82: What about database transactions?**  
A: MongoDB transactions would coordinate DB operations but do not solve external Cloudinary atomicity.

## 11. Failure scenarios

**Q83: What if Cloudinary is down during avatar registration?**  
A: Upload returns an error; `uploadOnCloudinary` removes local file and `registerUser` handles avatar failure inconsistently.

**Q84: What if refresh token cookie is stolen?**  
A: Since DB exact-match only, it can mint new tokens until rotated or removed.

**Q85: What if access JWT expires during a request?**  
A: `JWT.verify` throws and the middleware returns 401.

**Q86: What if video thumbnail update succeeds but old thumbnail delete fails?**  
A: The DB has the new thumbnail and the old asset remains; delete helper generally suppresses/returns errors.

**Q87: What if a video delete succeeds but Like delete fails?**  
A: Orphan Like documents may remain referencing the deleted video.

**Q88: What if a comment delete succeeds but Like cleanup fails?**  
A: Orphan likes may remain.

**Q89: What if the CORS origin is wrong?**  
A: Browser requests fail before Express route handling.

**Q90: What if `/env` dotenv path is used in a deployed environment?**  
A: Environment variables may not load from repository `.env`.
