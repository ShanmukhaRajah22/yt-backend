# 09 - Code Review and Improvements

## CRITICAL

1. **Refresh token endpoint does not verify JWT**
   - Where: `src/controllers/user.controller.js`, `refreshAccessToken`
   - Problem: It searches for exact database match instead of verifying signature/expiry.
   - Impact: Refresh flow is database-matched and not standards-compliant; an expired/corrupted but exact stored token could remain useful only if copied because the stored token already represents prior rotation. A production refresh flow needs JWT verification and reuse detection.
   - Fix: Verify refresh JWT, check `_id`, compare token version/jTI and rotate atomically.

2. **No unique constraints for likes/subscriptions**
   - Where: like and subscription models/controllers
   - Problem: Read-check-create toggles are racy.
   - Impact: Duplicate likes/subscriptions.
   - Fix: compound unique indexes `{likedBy,target}`; subscription `{subscriber,channel}`. Use atomic upsert/delete.

3. **No transactions for media/database cleanup**
   - Where: video delete/update and registration
   - Problem: MongoDB and Cloudinary operations cannot roll back together.
   - Impact: Orphan assets or orphan database records.
   - Fix: outbox/job queue and cleanup retries plus reversible upload status.

## HIGH

4. **Deployment/dotenv mismatch**
   - Where: `src/index.js`, `vercel.json`
   - Problem: dotenv uses `/env`; Vercel points to missing root `index.js`.
   - Impact: Server may fail to start or load env.
   - Fix: `dotenv.config()` or explicit `.env`, and `src/index.js`/root entry.

5. **Sensitive fields can be exposed**
   - Where: login and auth middleware `.select("******")`
   - Problem: malformed projection.
   - Impact: Password/hash or refresh token may leak through login or req.user.
   - Fix: explicit `.select("-password -refreshToken")`.

6. **Unpublished video detail is accessible**
   - Where: `src/controllers/video.controller.js`, `getVideoById`
   - Problem: Detail route only loads by ID and has no `isPublished` or owner check.
   - Impact: Authenticated users can read private/unpublished media URLs.
   - Fix: allow owner or published status; public route should not require auth if owner isn't needed.

7. **Malformed playlist owner check**
   - Where: `src/controllers/playlist.controller.js`, add/remove
   - Problem: expression compares combined short-circuit values instead of playlist owner.
   - Impact: Authorization may allow or deny incorrectly.
   - Fix: `if (playlist.owner.toString() !== req.user._id.toString())`.

8. **No rate limiting or brute-force protection**
   - Where: app and auth routes
   - Impact: login/refresh abuse.
   - Fix: per-IP/user limiter and account lockout/backoff.

9. **No file validation**
   - Where: Multer middleware
   - Impact: Arbitrary file types/large data can reach Cloudinary.
   - Fix: allowlist MIME and extensions, signatures, size limits and video-specific limits.

10. **Comment delete leaves other users' likes; tweet delete leaves likes**
    - Where: comment/tweet delete controllers
    - Impact: orphan likes.
    - Fix: delete all likes by target, preferably transaction or cleanup job.

## MEDIUM

11. **Missing foreign-key indexes**
12. **Dynamic `sortBy` accepts arbitrary aggregation fields**
13. **No CORS production allowlist**
14. **No pagination for tweets/subscriptions/playlists**
15. **View counts can be inflated**
16. **No CSRF protection**
17. **No validation for email format/password length/content length**
18. **No tests or test scripts**
19. **No global error logger/central error middleware**
20. **Cloudinary helper has unreachable error logging**
21. **`deleteOnCloudinary` does not return its result**
22. **No transactions/rollback for sequential DB operations**
23. **No caching or Redis**
24. **No API/documentation schema generation**
25. **No `helmet` security headers**

## LOW

26. **Console logging of request/userId/upload paths**
27. **Default fields use `defaultValue` instead of `default`**
28. **Spelling and status inconsistencies**: `ApiResponse` registration sends status 200 inside a 201 HTTP response
29. **TODO comments remain in dashboard/subscription**
30. **Dashboard `Like` import is unused**
31. **Vercel config is at project root but entry is inside `src`**
32. **Static `public/temp/.gitkeep` is the only frontend content**
33. **No package scripts for lint/test/build**

## Actual bugs versus optional improvements

Actual bugs:
- deployment env/entry mismatch
- malformed playlist authorization expression
- potentially missing sensitive-field projection
- malformed video defaults
- race-prone toggles
- unpublished detail exposure
- partial delete/update cleanup
- comment/tweet orphan likes

Optional improvements:
- caching
- type-safe validation library
- service/repository split
- test suite
- role system
- observability
- CDN/pagination refinements
