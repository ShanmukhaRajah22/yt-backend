# 06 - API Documentation

Base: `/api/v1`

Authentication means `Authorization: Bearer <accessToken>` or `accessToken` cookie.

## Health

| Method | Endpoint | Purpose | Middleware | Controller | DB operation |
|---|---|---|---|---|---|
| GET | `/healthcheck/` | Health response | none | `healthcheck` | none |

Response: `{statusCode:200,data:{message:"Everything is O.K"},message:"Ok",success:true}`

## Users

| Method | Endpoint | Purpose | Middleware | Controller | DB operation |
|---|---|---|---|---|---|
| POST | `/users/register` | Register | Multer fields avatar/coverImage | `registerUser` | find, Cloudinary, create, find |
| POST | `/users/login` | Login | upload.none | `loginUser` | find, update refreshToken |
| POST | `/users/logout` | Logout | verifyJWT | `logoutUser` | unset refreshToken |
| POST | `/users/refresh-token` | Refresh tokens | none | `refreshAccessToken` | find refreshToken, update |
| POST | `/users/change-password` | Change password | upload.none, verifyJWT | `changeCurrentPassword` | find, save |
| GET | `/users/current-user` | Current user | verifyJWT | `getCurrentUser` | `req.user` |
| PATCH | `/users/update-user` | Update name/email | upload.none, verifyJWT | `updateUserDetails` | findByIdAndUpdate |
| PATCH | `/users/update-avatar` | Replace avatar | verifyJWT, Multer one | `updateUserAvatar` | find/update + Cloudinary delete |
| PATCH | `/users/update-coverImg` | Replace cover | verifyJWT, Multer one | `updateUserCoverImage` | find/update + Cloudinary delete |
| GET | `/users/c/:username` | Channel profile | verifyJWT | `getUserChannelProfile` | user/subscription aggregates |
| GET | `/users/watch-history` | Current history | verifyJWT | `getWatchHistory` | nested video/user lookup |

Registration body: multipart `username,email,fullName,password`, `avatar` required, `coverImage` optional.

Login body: JSON/form `username` or `email`, `password`. On success the access/refresh tokens are both cookies and response fields.

Refresh body/cookie: `refreshToken`. Logout requires access auth.

## Videos

| Method | Endpoint | Purpose | Middleware | Controller | DB operation |
|---|---|---|---|---|---|
| GET | `/video/` | List published videos | none | `getAllVideos` | aggregate/paginate |
| POST | `/video/` | Upload | verifyJWT, Multer fields | `publishAVideo` | create |
| GET | `/video/v/:videoId` | View detail | verifyJWT | `getVideoById` | aggregate, increment, watch history |
| PATCH | `/video/v/:videoId` | Update | verifyJWT, thumbnail Multer | `updateVideo` | find/update |
| DELETE | `/video/v/:videoId` | Delete | verifyJWT | `deleteVideo` | delete video/likes/comments |
| PATCH | `/video/toggle/publish/:videoId` | Toggle publish | verifyJWT | `togglePublishStatus` | find/update |

List query: `page`, `limit`, `query`, `sortBy` (`views`,`createdAt`,`duration` documented in comments), `sortType` (`asc`/other becomes descending), `userId`.

Upload multipart: `videoFile`, `thumbnail`, `title`, `description`. It creates `isPublished:false`.

Detail returns projected `videoFile.url,title,description,views,createdAt,duration,owner,likesCount,isLiked`. It increments views and watch history after fetching.

## Tweets

| Method | Endpoint | Purpose | Middleware | Controller | DB operation |
|---|---|---|---|---|---|
| POST | `/tweet/` | Create | verifyJWT, no body files | `createTweet` | create |
| GET | `/tweet/user/:userId` | List user tweets | verifyJWT, no body files | `getUserTweets` | aggregate |
| PATCH | `/tweet/:tweetId` | Update | verifyJWT, no body files | `updateTweet` | find/update |
| DELETE | `/tweet/:tweetId` | Delete | verifyJWT, no body files | `deleteTweet` | find/delete |

Body: `content`.

## Comments

| Method | Endpoint | Purpose | Middleware | Controller | DB operation |
|---|---|---|---|---|---|
| GET | `/comment/:videoId` | Paginated comments | verifyJWT, upload.none | `getVideoComments` | find video, aggregate/paginate |
| POST | `/comment/:videoId` | Add | verifyJWT, upload.none | `addComment` | find video, create |
| PATCH | `/comment/c/:commentId` | Update | verifyJWT, upload.none | `updateComment` | find/update |
| DELETE | `/comment/c/:commentId` | Delete | verifyJWT, upload.none | `deleteComment` | find/delete, limited like cleanup |

Query `page`,`limit`; body `content`.

## Likes

| Method | Endpoint | Purpose | Middleware | Controller | DB operation |
|---|---|---|---|---|---|
| POST | `/likes/toggle/v/:videoId` | Toggle video like | verifyJWT | `toggleVideoLike` | find/delete-or-create |
| POST | `/likes/toggle/c/:commentId` | Toggle comment like | verifyJWT | `toggleCommentLike` | find/delete-or-create |
| POST | `/likes/toggle/t/:tweetId` | Toggle tweet like | verifyJWT | `toggleTweetLike` | find/delete-or-create |
| GET | `/likes/videos` | Liked videos | verifyJWT | `getLikedVideos` | aggregate |

## Subscriptions

| Method | Endpoint | Purpose | Middleware | Controller | DB operation |
|---|---|---|---|---|---|
| GET | `/subscriptions/c/:channelId` | Channel subscribers | verifyJWT | `getUserChannelSubscribers` | aggregate |
| POST | `/subscriptions/c/:channelId` | Toggle subscription | verifyJWT | `toggleSubscription` | find/delete-or-create |
| GET | `/subscriptions/u/:subscriberId` | Subscribed channels | verifyJWT | `getSubscribedChannels` | aggregate |

## Playlists

| Method | Endpoint | Purpose | Middleware | Controller | DB operation |
|---|---|---|---|---|---|
| POST | `/playlist/` | Create | verifyJWT, upload.none | `createPlaylist` | create |
| GET | `/playlist/:playlistId` | Playlist with videos | verifyJWT, upload.none | `getPlaylistById` | aggregate |
| PATCH | `/playlist/:playlistId` | Update metadata | verifyJWT, upload.none | `updatePlaylist` | find/update |
| DELETE | `/playlist/:playlistId` | Delete | verifyJWT, upload.none | `deletePlaylist` | find/delete |
| PATCH | `/playlist/add/:videoId/:playlistId` | Add video | verifyJWT, upload.none | `addVideoToPlaylist` | find video/playlist, $addToSet |
| PATCH | `/playlist/remove/:videoId/:playlistId` | Remove video | verifyJWT, upload.none | `removeVideoFromPlaylist` | find video/playlist, $pull |
| GET | `/playlist/user/:userId` | User playlists | verifyJWT, upload.none | `getUserPlaylists` | aggregate |

Body: `name,description` for create/update.

## Dashboard

| Method | Endpoint | Purpose | Middleware | Controller | DB operation |
|---|---|---|---|---|---|
| GET | `/dashboard/stats` | Channel counts | verifyJWT | `getChannelStats` | two aggregates |
| GET | `/dashboard/videos` | Channel videos | verifyJWT | `getChannelVideos` | video/like aggregate |
