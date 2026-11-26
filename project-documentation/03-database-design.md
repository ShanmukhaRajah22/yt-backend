# 03 - Database Design

Database name: `silvertube`.

```mermaid
erDiagram
    USER ||--o{ VIDEO : owns
    USER ||--o{ TWEET : owns
    USER ||--o{ COMMENT : owns
    USER ||--o{ PLAYLIST : owns
    USER o{--o{ USER : subscribes
    USER ||--o{ LIKE : creates
    USER o{--o{ VIDEO : watchHistory
    VIDEO ||--o{ COMMENT : has
    VIDEO ||--o{ LIKE : receives
    TWEET ||--o{ LIKE : receives
    COMMENT ||--o{ LIKE : receives
    PLAYLIST o{--o{ VIDEO : contains
```

## 1. User collection

Model: `src/models/user.model.js`, export `User`

| Field | Type | Required | Defaults/validation | Notes |
|---|---|---|---|---|
| `username` | String | yes | unique, lowercase, trim, indexed | Also used for channel URLs |
| `email` | String | yes | unique, lowercase, trim | No explicit email format validation |
| `fullName` | String | yes | trim, indexed | Display name |
| `avatar` | embedded `{public_id,url}` | yes | none | Cloudinary object |
| `coverImage` | embedded `{public_id,url}` | no | none | Cloudinary object |
| `watchHistory` | ObjectId array | no | ref `Video`, defaults to `[]` | `$addToSet` prevents duplicates |
| `password` | String | yes | bcrypt cost 10 pre-save | No minimum length validation in schema |
| `refreshToken` | String | no | none | One stored refresh token per user |
| `createdAt`, `updatedAt` | Date | automatic | timestamps | Mongoose managed |

Example:

```json
{
  "_id": "...",
  "username": "raj",
  "email": "raj@example.com",
  "fullName": "Raj",
  "avatar": {"public_id":"avatars/abc","url":"https://..."},
  "coverImage":{"public_id":"","url":""},
  "watchHistory":["video-id"],
  "password":"$2b$10$...",
  "refreshToken":"jwt...",
  "createdAt":"...",
  "updatedAt":"..."
}
```

`username` and `email` have schema `unique`; Mongoose relies on MongoDB unique indexes. `fullName` and `username` are indexed; `email` uniqueness is schema-level but no explicit index declaration is needed because `unique: true` creates an index.

## 2. Video collection

Model: `src/models/video.model.js`, export `Video`

| Field | Type | Required | Default/validation |
|---|---|---|---|
| `videoFile.url/public_id` | embedded object Strings | yes | Cloudinary metadata |
| `thumbnail.url/public_id` | embedded object Strings | yes | Cloudinary metadata |
| `owner` | ObjectId ref User | no | no ownership default |
| `title` | String | yes | no trim/length limits |
| `description` | String | yes | no length limits |
| `duration` | Number | yes | Cloudinary-provided |
| `views` | Number | no | **Bug:** model uses `defaultValue`, not `default`; new docs may not receive a default here |
| `isPublished` | Boolean | no | **Bug:** model uses `defaultValue`, not `default`; controller explicitly sets false on upload |
| timestamps | Dates | automatic | created/updated |

The list route filters `{isPublished:true}`. `getAllVideos` sorts by `views`, `createdAt`, or `duration` based on unvalidated `sortBy`; aggregation sort field injection is a risk.

## 3. Tweet

`content` is required. `owner` is an ObjectId referencing `User`. Timestamps are automatic.

## 4. Comment

`content` is required. `video` references `Video`; `owner` references `User`. Timestamps are automatic. `mongoose-aggregate-paginate-v2` is enabled.

## 5. Like

This is a polymorphic join collection. One like document has one of `video`, `comment`, or `tweet`, plus `likedBy`.

One conceptual like relation should be unique, but the model has no compound unique index. The toggles do a `findOne`, then delete/create; concurrent requests can create duplicate records.

## 6. Subscription

`subscriber` and `channel` are User ObjectIds. It represents a many-to-many relationship. No unique compound index exists on `{subscriber,channel}`, so concurrent toggles or direct inserts can duplicate subscriptions.

## 7. Playlist

`name` and `description` are required. `videos` is an array of Video ObjectIds. `owner` references User. Timestamps are automatic. `$addToSet` prevents duplicate video entries on normal add operations.

## Relationships and storage

- Embedded: Cloudinary image/video metadata; playlist video ID array; watch history array.
- Referenced: owners and social targets use ObjectIds.
- One-to-many: User->videos/tweets/comments/playlists, Video->comments/likes.
- Many-to-many: users->users via subscriptions, users->videos via likes/watchHistory, playlists->videos.

## Important query behavior

- `getAllVideos`: optional Atlas `$search`, owner match, published match, sort, owner lookup and aggregate pagination.
- `getVideoById`: video lookup, likes lookup, owner/subscription lookup, then view and watch-history updates.
- `getChannelStats`: subscriber and video/like aggregations.
- `getUserChannelProfile`: subscriber and subscribed-channel lookups plus counts.
- `getWatchHistory`: nested lookups for videos and owners.
- Liked videos and comments: aggregation lookups instead of document population.

## Missing indexes and likely N+1/expensive patterns

No explicit indexes exist for the common foreign-key fields: video `owner`, comment `video`/`owner`, like `video`/`comment`/`tweet`/`likedBy`, subscription `subscriber`/`channel`, and playlist `owner`. MongoDB may perform collection scans for toggle lookups and list queries. Aggregations repeatedly look up likes/subscriptions, and dashboard queries can become expensive. No pagination is implemented for likes, subscriptions or playlists.
