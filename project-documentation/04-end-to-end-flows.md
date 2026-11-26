# 04 - Important End-to-End Flows

## Registration

1. Client sends `POST /api/v1/users/register` multipart fields `username`, `email`, `fullName`, `password`, `avatar`, optional `coverImage`.
2. `registerUser` checks that all text fields trim to non-empty.
3. It checks for an existing username/email in `User`.
4. Multer writes files to `public/temp`.
5. `uploadOnCloudinary` uploads avatar and cover image and removes local files.
6. `User.create` stores Cloudinary metadata.
7. The password pre-save hook hashes with bcrypt cost 10.
8. Response is the created user minus password/refresh token.

Partial issue: Cloudinary errors are not always distinguished from successful responses. `coverImage` is not required, while avatar is.

## Login

1. Client sends `POST /api/v1/users/login` with username or email and password.
2. `loginUser` uses `$or` to find a user.
3. `comparePassword` compares bcrypt hash.
4. `generateAccessAndRefreshToken` creates JWTs and overwrites `user.refreshToken`.
5. Express sets HTTP-only secure `SameSite=None` cookies.
6. The response includes user, access token and refresh token.

The login currently uses `.select("******")`, a malformed/incomplete projection intended to remove sensitive fields. It may not reliably exclude password and refreshToken.

## Refresh

1. Client sends refresh token via cookie or JSON body.
2. `refreshAccessToken` finds a user whose stored `refreshToken` exactly matches.
3. It issues a new access token and refresh token and rotates the stored refresh token.

The code does not verify the refresh token with `JWT.verify`; it trusts a database match.

## Logout

`POST /api/v1/users/logout` requires verifyJWT, `$unset`s `refreshToken`, then clears both cookies. Access tokens remain cryptographically valid until expiry because there is no access-token denylist.

## Upload and publish a video

1. Authenticated client sends `POST /api/v1/video` multipart fields `videoFile`, `thumbnail`, `title`, `description`.
2. Multer stages files under `public/temp`.
3. Cloudinary uploads each file; `duration` comes from Cloudinary's video result.
4. `Video.create` saves the owner and media metadata with `isPublished:false`.
5. The owner calls `PATCH /api/v1/video/toggle/publish/:videoId`.
6. Only the owner can toggle; database `isPublished` is read and inverted.

## Watch a video

1. Authenticated `GET /api/v1/video/v/:videoId`.
2. Aggregation loads likes, owner, subscription count and `isLiked/isSubscribed`.
3. The returned payload is the first aggregation element.
4. `views` is incremented atomically with `$inc`.
5. The video ID is added to `watchHistory` with `$addToSet`.

No view deduplication is implemented; every detail request increments a view.

## Update/delete a video

Update requires the owner, title, description and thumbnail. The old thumbnail is deleted after the database update. Deletion is similarly owner-checked. The video document is deleted first, then Cloudinary assets and dependent likes/comments. This is not transactional: failure leaves partial cleanup.

## Comments

`GET /api/v1/comment/:videoId` uses an aggregate with owner and like lookups, sorts newest first and paginates. `POST` verifies the video exists and creates a comment owned by `req.user`. Update/delete require owner identity.

## Likes

Each toggle first searches for `{targetId,likedBy}`. It deletes or creates a Like record. No unique database constraint makes this operation concurrency-safe. Comment deletion only deletes likes matching both comment ID and `likedBy:req.user`—for one deletion owner, this is narrower than deleting all likes on the comment.

## Subscriptions

Subscription toggle searches `{subscriber:req.user._id,channel:channelId}`. A matching record is deleted; otherwise it is created. It does not prevent a user from subscribing to themselves. There is no unique compound index or transaction.

## Playlists

Create/update/delete require authentication and owner checks. Add/remove use ObjectIds and `$addToSet`/`$pull`. The owner check expression:

```js
(playlist.owner?.toString() && video.owner.toString()) !== req.user._id.toString()
```

uses JavaScript short-circuit string behavior and is not a direct check of both owners. It can be incorrect. Playlist retrieval joins videos and users, and filters returned playlist videos to published items.

## Tweets

Tweets use normal CRUD. `getUserTweets` aggregates owner details and like details, computes counts and `isLiked`, and sorts by `createdAt` descending.

## Dashboard

Dashboard stats run a subscription count aggregate and a video aggregate that looks up likes and groups total views, likes and videos. Channel videos perform another video aggregate, look up likes, convert `createdAt` with `$dateToParts`, and sort.
