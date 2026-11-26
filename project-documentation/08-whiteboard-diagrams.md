# 08 - Whiteboard Diagrams

## 1. Complete system architecture

```mermaid
flowchart LR
    Client[API client / browser] --> App[Express app]
    App --> Middlewares[CORS / JSON / cookies / morgan]
    Middlewares --> Routes[Route modules]
    Routes --> Auth[Multer / JWT middleware]
    Auth --> Controllers[Controllers]
    Controllers --> Mongo[(MongoDB silvertube)]
    Controllers --> Cloudinary[Cloudinary]
```

Draw first: client, Express app, route/middleware/controller, MongoDB, Cloudinary. Explain arrows as HTTP, middleware handoff, Mongoose calls and external upload. The interviewer may ask where authentication state lives: refresh token in MongoDB plus JWT stateless access validation.

## 2. Frontend-to-backend request flow

```mermaid
sequenceDiagram
    participant C as Client
    participant R as Route
    participant M as Middleware
    participant V as Controller
    participant D as MongoDB
    C->>R: HTTP request
    R->>M: authenticate / parse
    M->>V: req with req.user
    V->>D: query/update/aggregate
    D-->>V: document/result
    V-->>C: ApiResponse or error JSON
```

Draw request path and return path separately. Mention `asyncHandler` catches errors and `CORS/cookie-parser/morgan` run before routes.

## 3. Database ER diagram

```mermaid
erDiagram
    USER ||--o{ VIDEO : owns
    USER ||--o{ TWEET : owns
    USER ||--o{ COMMENT : owns
    USER ||--o{ PLAYLIST : owns
    USER o{--o{ USER : subscription
    USER ||--o{ LIKE : likedBy
    VIDEO ||--o{ COMMENT : has
    VIDEO ||--o{ LIKE : target
    TWEET ||--o{ LIKE : target
    COMMENT ||--o{ LIKE : target
    PLAYLIST o{--o{ VIDEO : videos
```

Draw normalized user first. Then add social/playlist references. Explain watchHistory and playlist videos are ObjectId arrays inside their owner documents.

## 4. Authentication flow

```mermaid
sequenceDiagram
    participant C as Client
    participant U as Users controller
    participant D as MongoDB
    participant J as JWT

    C->>U: login credentials
    U->>D: find user
    D-->>U: hash
    U->>J: sign access and refresh JWT
    U->>D: store refreshToken
    U-->>C: Set cookies + JSON tokens
    C->>U: protected request
    U->>J: verify access token
    J-->>U: decoded _id
    U->>D: find user
```

Draw login, cookie, protected request and refresh as four separate transitions. Mention access is stateless, refresh state is stored in MongoDB.

## 5. Main video workflow

```mermaid
flowchart TD
    A[Upload video POST] --> B[JWT verify]
    B --> C[Multer]
    C --> D[Cloudinary upload]
    D --> E[Create Video false]
    E --> F[Owner toggles publish]
    F --> G[isPublished true]
    G --> H[Public list aggregates]
    H --> I[Video detail]
    I --> J[$inc views]
    I --> K[$addToSet watchHistory]
```

Explain this is the main business flow. Distinguish upload metadata state from Cloudinary storage state.

## 6. External API integration

```mermaid
flowchart LR
    Multer[Multer local file] --> Upload[uploadOnCloudinary]
    Upload --> Cloud[Cloudinary]
    Cloud --> Result[url, secure_url, public_id, duration]
    Result --> DB[MongoDB document]
    Result --> Cleanup[delete local temp file]
```

Draw local disk, Cloudinary and MongoDB. Arrows represent upload, metadata return and local cleanup.

## 7. Deployment architecture

```mermaid
flowchart LR
    Client --> Platform[Node Express hosting]
    Platform --> Mongo[(MongoDB)]
    Platform --> Cloud[Cloudinary]
```

The repository has an intended Vercel configuration, but it points at `./index.js` instead of `src/index.js`. Be honest that deployment configuration is incomplete.
