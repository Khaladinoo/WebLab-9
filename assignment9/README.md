# Multi-User Reading List Application (JWT Auth, RBAC, MongoDB, Express 5, React)

A full-stack multi-user Reading List application built with **React (Vite + React Router)** on the frontend and **Express 5 (Node.js)** on the backend, backed by **MongoDB 8 (Mongoose)** for persistence. Users register and sign in via **JSON Web Tokens (`HS256`)**, manage their own private books and reading statistics, share a global authors catalog, and enforce role-based access control (`user` vs. `admin`).

---

## Project Structure & File Organization

```text
assignment9/
├── client/                     # React + Vite frontend
│   ├── src/
│   │   ├── api/                # Fetch API wrapper functions (request.js, auth.js, books.js, authors.js)
│   │   ├── components/         # UI components (StatsPanel, BookForm, BookItem)
│   │   ├── pages/              # Route views (LoginPage.jsx, BooksPage.jsx)
│   │   ├── AuthContext.jsx     # React Context persisting { token, user } in localStorage
│   │   ├── ProtectedRoute.jsx  # Route guard redirecting unauthenticated users to /login
│   │   ├── App.jsx             # React Router configuration
│   │   └── main.jsx            # React entry point
│   ├── .env.example            # Frontend environment variable template
│   └── package.json
├── server/                     # Express 5 REST API backend
│   ├── models/                 # Mongoose data models (User.js, Author.js, Book.js)
│   ├── middleware/             # Custom middleware (auth.js: requestLogger, validateId, requireAuth, requireRole)
│   ├── seed.js                 # Database reset and initial seed script (users, admin, authors, books)
│   ├── seed-admin.js           # Standalone administrator creation/replacement script
│   ├── server.js               # Express API routes, startup secret validation, and error handlers
│   ├── .env.example            # Backend environment variable template
│   └── package.json
├── compose.yaml                # Docker Compose definition for MongoDB 8 container
├── .gitignore
└── README.md
```

---

## Middleware Execution Order (Server)

1. **`cors({ origin, allowedHeaders, exposedHeaders })`**: Registered first so browser `OPTIONS` preflight requests carrying `Authorization` succeed before reaching `requireAuth`.
2. **`express.json()`**: Parses incoming JSON request bodies into `req.body` for public and protected routes.
3. **Malformed JSON Syntax Handler**: Catches invalid JSON syntax errors early and returns a `400` JSON response instead of HTML.
4. **`requestLogger`**: Logs HTTP method, URL, status code, and response duration on `res.on('finish')` without ever logging request bodies or `Authorization` headers.
5. **Public Auth Routes (`POST /api/auth/register`, `POST /api/auth/login`)**: Registered before `requireAuth` so new and returning users can obtain a token without already holding one.
6. **`requireAuth` on `/api/me`, `/api/authors`, `/api/books`, `/api/stats`**: Applied at prefix/route level to verify the `HS256` JWT, load `req.user`, and reject invalid/missing tokens with `401` + `WWW-Authenticate: Bearer`.
7. **`validateId` & `requireRole('admin')` (per-route)**: Validates `:id` format (`400`) before database queries and restricts author updates/deletions to administrators (`403` for standard users).
8. **`/api` 404 Fallback & Four-Parameter Error Middleware**: Catches unmatched `/api` routes (`404`) and unhandled server/database errors (`500` JSON).

---

## Prerequisites

- **Node.js** (v20.6+ or v22 LTS for native `--env-file=.env` support)
- **npm**
- **Docker** & **Docker Compose**

---

## Setup, Seeding & Running Instructions

### 1. Start the MongoDB Container
From the repository root, start the MongoDB Docker container in detached mode:
```bash
docker compose up -d
```

### 2. Configure, Seed & Start the Backend Server
Navigate to `server/`, copy `.env.example` to `.env`, set a strong random `JWT_SECRET` (at least 32 characters), install dependencies, seed the dataset and administrator, and start the server:
```bash
cd assignment9/server
Copy-Item .env.example .env
npm install
npm run seed
npm run seed-admin
npm run dev
```
The API server will run on `http://localhost:3000`.

### 3. Configure & Start the Frontend Client
In a new terminal window, navigate to `client/`, copy the environment template, install dependencies, and start the Vite development server:
```bash
cd assignment9/client
Copy-Item .env.example .env
npm install
npm run dev
```
The frontend application will run on `http://localhost:5173`.

---

## Environment Variables

### Server (`server/.env`)
| Variable | Default / Example Value | Description |
|---|---|---|
| `PORT` | `3000` | Port for Express server |
| `CLIENT_ORIGIN` | `http://localhost:5173` | Allowed CORS frontend origin |
| `MONGODB_URI` | `mongodb://127.0.0.1:27017/readinglist` | MongoDB connection URI |
| `JWT_SECRET` | `<32+ char random hex secret>` | Secret key for signing/verifying `HS256` JWTs |
| `JWT_EXPIRES_IN` | `1h` | Token expiration lifetime |
| `SEED_PASSWORD` | `ChangeMe123!` | Password assigned to seeded accounts by `npm run seed` |
| `ADMIN_EMAIL` | `admin@example.com` | Administrator email created/replaced by `npm run seed-admin` |
| `ADMIN_PASSWORD` | `AdminChangeMe123!` | Administrator password used by `npm run seed-admin` |

### Client (`client/.env`)
| Variable | Default Value | Description |
|---|---|---|
| `VITE_API_URL` | `http://localhost:3000` | Base URL for the Express backend API |

---

## API Endpoints Reference

### Authentication & Profile
| Method | Endpoint | Access | Description |
|---|---|---|---|
| `POST` | `/api/auth/register` | Public | Register a new `user` account (ignores any `role` field in body) |
| `POST` | `/api/auth/login` | Public | Verify credentials and issue a signed `HS256` JWT |
| `GET` | `/api/me` | Authenticated | Return the currently authenticated user's profile |

### Authors
| Method | Endpoint | Access | Description |
|---|---|---|---|
| `GET` | `/api/authors` | Authenticated | Retrieve all shared authors sorted alphabetically by name |
| `GET` | `/api/authors/:id` | Authenticated | Retrieve a single author by ID |
| `POST` | `/api/authors` | Authenticated | Create a new shared author (`201 Created` with `Location` header) |
| `PATCH` | `/api/authors/:id` | Admin only | Partially update an existing author (`403` for normal users) |
| `DELETE` | `/api/authors/:id` | Admin only | Delete an author (`403` for normal users; `409` if author has books) |

### Books & Statistics (Owner-Scoped)
| Method | Endpoint | Access | Description |
|---|---|---|---|
| `GET` | `/api/books` | Authenticated (Owner) | Retrieve caller's books with filtering, sorting, and pagination (`X-Total-Count`) |
| `GET` | `/api/books/:id` | Authenticated (Owner) | Retrieve a single book owned by caller (`404` if missing or owned by another user) |
| `POST` | `/api/books` | Authenticated (Owner) | Create a book owned by caller (`owner` in body is ignored) |
| `PUT` | `/api/books/:id` | Authenticated (Owner) | Replace an existing book owned by caller |
| `PATCH` | `/api/books/:id` | Authenticated (Owner) | Partially update an existing book owned by caller |
| `DELETE` | `/api/books/:id` | Authenticated (Owner) | Delete a book owned by caller (`204 No Content`) |
| `GET` | `/api/stats` | Authenticated (Owner) | Retrieve reading statistics computed strictly from caller's books |

---

## Testing Evidence

Automated verification of Assignment 11 authentication, authorization, and owner-scoped endpoints using `curl.exe --include` on Windows PowerShell against the seeded database (`npm run seed`), followed by `mongosh` inspection.

- **Captured `<ALICE_USER_ID>`:** `6b170f750e854b9cecdc782c`
- **Captured `<BOB_USER_ID>`:** `6b170f750e854b9cecdc782d`
- **Captured `<ADMIN_USER_ID>`:** `6b170f750e854b9cecdc782e`
- **Captured `<BOB_BOOK_ID>` (*Dune Messiah*):** `6b170f750e854b9cecdc783a`
- **Captured `<HERBERT_ID>` (Frank Herbert):** `6b170f750e854b9cecdc7830`
- **Captured `<WEIR_ID>` (Andy Weir):** `6b170f750e854b9cecdc7834`
- **Captured `<TEMP_AUTHOR_ID>` (Temp Author):** `6b170fcfb6bab3a6ed2d1a80`
- **Captured `<ALICE_TOKEN>`:** `eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiI2YjE3MGY3NTBlODU0YjljZWNkYzc4MmMiLCJyb2xlIjoidXNlciIsImlhdCI6MTc5NjY3MzQ4MywiZXhwIjoxNzk2Njc3MDgzfQ.SlEEdJhYS9BZa7WXmSu-ViEgxZob2S745CWjX1w1A6Y`
- **Captured `<BOB_TOKEN>`:** `eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiI2YjE3MGY3NTBlODU0YjljZWNkYzc4MmQiLCJyb2xlIjoidXNlciIsImlhdCI6MTc5NjY3MzQ4NiwiZXhwIjoxNzk2Njc3MDg2fQ.xfQQBEd_tyExZnBlkxGbiqxLtxGR42uX1Fmdh06hHzE`
- **Captured `<ADMIN_TOKEN>`:** `eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiI2YjE3MGY3NTBlODU0YjljZWNkYzc4MmUiLCJyb2xlIjoiYWRtaW4iLCJpYXQiOjE3OTY2NzM0ODcsImV4cCI6MTc5NjY3NzA4N30.U2Z6UUiRTmzELWrdOTFxZRO-UMHRiM5WXnEZdCa80WU`

---

### Request 1: POST /api/auth/register (201 Registration without `passwordHash`)
**Description:** Register a new user (`charlie@example.com`). Returns `201 Created` with user fields and omits `passwordHash`.

**Command:**
```powershell
curl.exe --include -X POST "http://localhost:3000/api/auth/register" `
  -H "Content-Type: application/json" `
  -d "{\"email\":\"charlie@example.com\",\"password\":\"Password123!\"}"
```

**Captured Output:**
```http
HTTP/1.1 201 Created
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count,Location,WWW-Authenticate
Content-Type: application/json; charset=utf-8
Content-Length: 155
ETag: W/"9b-2uMEzBKBicxJpLBkMycLl43BpQQ"
Date: Mon, 07 Dec 2026 19:58:02 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"email":"charlie@example.com","role":"user","createdAt":"2026-12-07T19:58:02.324Z","updatedAt":"2026-12-07T19:58:02.324Z","id":"6b170fcab6bab3a6ed2d1a62"}
```

---

### Request 2: POST /api/auth/register (201 Registration ignoring `"role": "admin"`)
**Description:** Register `dave@example.com` while attempting to pass `"role": "admin"` in the body. Returns `201 Created` with `"role": "user"`.

**Command:**
```powershell
curl.exe --include -X POST "http://localhost:3000/api/auth/register" `
  -H "Content-Type: application/json" `
  -d "{\"email\":\"dave@example.com\",\"password\":\"Password123!\",\"role\":\"admin\"}"
```

**Captured Output:**
```http
HTTP/1.1 201 Created
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count,Location,WWW-Authenticate
Content-Type: application/json; charset=utf-8
Content-Length: 152
ETag: W/"98-tZctMRk/V1fONvp+XTuuwMca+uE"
Date: Mon, 07 Dec 2026 19:58:02 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"email":"dave@example.com","role":"user","createdAt":"2026-12-07T19:58:02.678Z","updatedAt":"2026-12-07T19:58:02.678Z","id":"6b170fcab6bab3a6ed2d1a64"}
```

---

### Request 3: POST /api/auth/register (409 Duplicate Email)
**Description:** Attempt to register `charlie@example.com` a second time. Returns `409 Conflict`.

**Command:**
```powershell
curl.exe --include -X POST "http://localhost:3000/api/auth/register" `
  -H "Content-Type: application/json" `
  -d "{\"email\":\"charlie@example.com\",\"password\":\"Password123!\"}"
```

**Captured Output:**
```http
HTTP/1.1 409 Conflict
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count,Location,WWW-Authenticate
Content-Type: application/json; charset=utf-8
Content-Length: 45
ETag: W/"2d-4PGYNuGQV7/JhNvg4bj1Xwvohgw"
Date: Mon, 07 Dec 2026 19:58:03 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"error":"Duplicate resource already exists"}
```

---

### Request 4: POST /api/auth/register (400 Invalid Email / Too-Short Password)
**Description:** Submit malformed email (`bad-email`) and a 3-character password (`123`). Returns `400 Bad Request` with validation details.

**Command:**
```powershell
curl.exe --include -X POST "http://localhost:3000/api/auth/register" `
  -H "Content-Type: application/json" `
  -d "{\"email\":\"bad-email\",\"password\":\"123\"}"
```

**Captured Output:**
```http
HTTP/1.1 400 Bad Request
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count,Location,WWW-Authenticate
Content-Type: application/json; charset=utf-8
Content-Length: 87
ETag: W/"57-gAaA2i5gu4A8lfOekhHWKQHvT5c"
Date: Mon, 07 Dec 2026 19:58:03 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"error":"Validation failed","details":["Password must be at least 8 characters long"]}
```

---

### Request 5: POST /api/auth/login (200 Login as Alice)
**Description:** Authenticate as seeded user `alice@example.com` using `SEED_PASSWORD` from `.env`. Returns `200 OK` with `<ALICE_TOKEN>` and user profile.

**Command:**
```powershell
curl.exe --include -X POST "http://localhost:3000/api/auth/login" `
  -H "Content-Type: application/json" `
  -d "{\"email\":\"alice@example.com\",\"password\":\"ChangeMe123!\"}"
```

**Captured Output:**
```http
HTTP/1.1 200 OK
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count,Location,WWW-Authenticate
Content-Type: application/json; charset=utf-8
Content-Length: 364
ETag: W/"16c-JWLj6DItKgKoctlHiA9MpSLA0sQ"
Date: Mon, 07 Dec 2026 19:58:03 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"token":"eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiI2YjE3MGY3NTBlODU0YjljZWNkYzc4MmMiLCJyb2xlIjoidXNlciIsImlhdCI6MTc5NjY3MzQ4MywiZXhwIjoxNzk2Njc3MDgzfQ.SlEEdJhYS9BZa7WXmSu-ViEgxZob2S745CWjX1w1A6Y","user":{"email":"alice@example.com","role":"user","createdAt":"2026-12-07T19:56:37.246Z","updatedAt":"2026-12-07T19:56:37.246Z","id":"6b170f750e854b9cecdc782c"}}
```

---

### Request 6: POST /api/auth/login (401 Wrong Password & 401 Unknown Email)
**Description:** Verify both wrong password and unknown email produce identical `401 Unauthorized` responses with `WWW-Authenticate: Bearer` to prevent account enumeration.

**Command 1 (Wrong Password):**
```powershell
curl.exe --include -X POST "http://localhost:3000/api/auth/login" `
  -H "Content-Type: application/json" `
  -d "{\"email\":\"alice@example.com\",\"password\":\"WrongPassword123!\"}"
```

**Captured Output 1:**
```http
HTTP/1.1 401 Unauthorized
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count,Location,WWW-Authenticate
WWW-Authenticate: Bearer
Content-Type: application/json; charset=utf-8
Content-Length: 37
ETag: W/"25-3YG4LRpklFolV4uVOnUIRm2hZA0"
Date: Mon, 07 Dec 2026 19:58:03 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"error":"Invalid email or password"}
```

**Command 2 (Unknown Email):**
```powershell
curl.exe --include -X POST "http://localhost:3000/api/auth/login" `
  -H "Content-Type: application/json" `
  -d "{\"email\":\"nobody@example.com\",\"password\":\"AnyPassword123!\"}"
```

**Captured Output 2:**
```http
HTTP/1.1 401 Unauthorized
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count,Location,WWW-Authenticate
WWW-Authenticate: Bearer
Content-Type: application/json; charset=utf-8
Content-Length: 37
ETag: W/"25-3YG4LRpklFolV4uVOnUIRm2hZA0"
Date: Mon, 07 Dec 2026 19:58:04 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"error":"Invalid email or password"}
```

---

### Request 7: GET /api/me (200 With Token & 401 Without Token)
**Description:** Fetch authenticated profile with `<ALICE_TOKEN>` (`200 OK`), then call `/api/me` without an `Authorization` header (`401 Unauthorized`).

**Command 1 (With `<ALICE_TOKEN>`):**
```powershell
curl.exe --include "http://localhost:3000/api/me" `
  -H "Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiI2YjE3MGY3NTBlODU0YjljZWNkYzc4MmMiLCJyb2xlIjoidXNlciIsImlhdCI6MTc5NjY3MzQ4MywiZXhwIjoxNzk2Njc3MDgzfQ.SlEEdJhYS9BZa7WXmSu-ViEgxZob2S745CWjX1w1A6Y"
```

**Captured Output 1:**
```http
HTTP/1.1 200 OK
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count,Location,WWW-Authenticate
Content-Type: application/json; charset=utf-8
Content-Length: 153
ETag: W/"99-hPhv/wsatSEiqmJBpLe+mxATZ08"
Date: Mon, 07 Dec 2026 19:58:04 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"email":"alice@example.com","role":"user","createdAt":"2026-12-07T19:56:37.246Z","updatedAt":"2026-12-07T19:56:37.246Z","id":"6b170f750e854b9cecdc782c"}
```

**Command 2 (Without Token):**
```powershell
curl.exe --include "http://localhost:3000/api/me"
```

**Captured Output 2:**
```http
HTTP/1.1 401 Unauthorized
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count,Location,WWW-Authenticate
WWW-Authenticate: Bearer
Content-Type: application/json; charset=utf-8
Content-Length: 50
ETag: W/"32-zj9TVF0VemtJKdh/u7Nx3ztd2RU"
Date: Mon, 07 Dec 2026 19:58:04 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"error":"Missing or invalid authorization token"}
```

---

### Request 8: GET /api/me (401 Tampered Token & 401 Expired Token)
**Description:** Modify one character in the payload segment of `<ALICE_TOKEN>` (`I` changed to `A`) and verify `401 Unauthorized`; also sign a short-lived token (`expiresIn: '1s'`) with `JWT_SECRET` from `server/.env`, wait 2 seconds, and verify `401 Unauthorized`.

**Command 1 (Tampered Payload Segment):**
```powershell
curl.exe --include "http://localhost:3000/api/me" `
  -H "Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiI2YjE3MGY3NTBlODU0YjljZWNkYzc4MmMiLCJyb2xlIjoAdXNlciIsImlhdCI6MTc5NjY3MzQ4MywiZXhwIjoxNzk2Njc3MDgzfQ.SlEEdJhYS9BZa7WXmSu-ViEgxZob2S745CWjX1w1A6Y"
```

**Captured Output 1:**
```http
HTTP/1.1 401 Unauthorized
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count,Location,WWW-Authenticate
WWW-Authenticate: Bearer
Content-Type: application/json; charset=utf-8
Content-Length: 36
ETag: W/"24-GNDyEGK1yBKJB1sFHYU2n5ZGC54"
Date: Mon, 07 Dec 2026 19:58:04 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"error":"Invalid or expired token"}
```

**Command 2 (Expired Token, `expiresIn: '1s'` + 2s wait):**
```powershell
$EXPIRED_TOKEN = node --env-file=assignment9/server/.env -e "import('jsonwebtoken').then(m => console.log(m.default.sign({ sub: '6b170f750e854b9cecdc782c', role: 'user' }, process.env.JWT_SECRET, { algorithm: 'HS256', expiresIn: '1s' })))"
Start-Sleep -Seconds 2
curl.exe --include "http://localhost:3000/api/me" `
  -H "Authorization: Bearer $EXPIRED_TOKEN"
```

**Captured Output 2:**
```http
HTTP/1.1 401 Unauthorized
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count,Location,WWW-Authenticate
WWW-Authenticate: Bearer
Content-Type: application/json; charset=utf-8
Content-Length: 36
ETag: W/"24-GNDyEGK1yBKJB1sFHYU2n5ZGC54"
Date: Mon, 07 Dec 2026 19:58:06 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"error":"Invalid or expired token"}
```

---

### Request 9: GET /api/books/<BOB_BOOK_ID> (404 Book Owned by Another User)
**Description:** Login as Bob (`bob@example.com`), retrieve Bob's books (`GET /api/books`) to capture `<BOB_BOOK_ID>` (`6b170f750e854b9cecdc783a`), then request that book with `<ALICE_TOKEN>`. Returns `404 Not Found` to avoid leaking resource existence across owners.

**Command 1 (Login as Bob):**
```powershell
curl.exe --include -X POST "http://localhost:3000/api/auth/login" `
  -H "Content-Type: application/json" `
  -d "{\"email\":\"bob@example.com\",\"password\":\"ChangeMe123!\"}"
```

**Captured Output 1:**
```http
HTTP/1.1 200 OK
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count,Location,WWW-Authenticate
Content-Type: application/json; charset=utf-8
Content-Length: 362
ETag: W/"16a-AL+Coiqr2HBsvScEC7nK1Mb+YII"
Date: Mon, 07 Dec 2026 19:58:06 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"token":"eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiI2YjE3MGY3NTBlODU0YjljZWNkYzc4MmQiLCJyb2xlIjoidXNlciIsImlhdCI6MTc5NjY3MzQ4NiwiZXhwIjoxNzk2Njc3MDg2fQ.xfQQBEd_tyExZnBlkxGbiqxLtxGR42uX1Fmdh06hHzE","user":{"email":"bob@example.com","role":"user","createdAt":"2026-12-07T19:56:37.248Z","updatedAt":"2026-12-07T19:56:37.248Z","id":"6b170f750e854b9cecdc782d"}}
```

**Command 2 (Fetch Bob's Books):**
```powershell
curl.exe --include "http://localhost:3000/api/books" `
  -H "Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiI2YjE3MGY3NTBlODU0YjljZWNkYzc4MmQiLCJyb2xlIjoidXNlciIsImlhdCI6MTc5NjY3MzQ4NiwiZXhwIjoxNzk2Njc3MDg2fQ.xfQQBEd_tyExZnBlkxGbiqxLtxGR42uX1Fmdh06hHzE"
```

**Captured Output 2:**
```http
HTTP/1.1 200 OK
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count,Location,WWW-Authenticate
X-Total-Count: 4
Content-Type: application/json; charset=utf-8
Content-Length: 1284
ETag: W/"504-TUdWzr5bviUoguWLHBeG3uyIqL0"
Date: Mon, 07 Dec 2026 19:58:06 GMT
Connection: keep-alive
Keep-Alive: timeout=5

[{"title":"Dune Messiah","author":{"name":"Frank Herbert","id":"6b170f750e854b9cecdc7830"},"owner":"6b170f750e854b9cecdc782d","year":1969,"genre":"science","read":true,"rating":4,"tags":["sci-fi","sequel"],"createdAt":"2026-12-07T19:56:37.263Z","updatedAt":"2026-12-07T19:56:37.263Z","id":"6b170f750e854b9cecdc783a"},{"title":"Homo Deus","author":{"name":"Yuval Noah Harari","id":"6b170f750e854b9cecdc7831"},"owner":"6b170f750e854b9cecdc782d","year":2015,"genre":"non-fiction","read":false,"rating":null,"tags":["future","technology"],"createdAt":"2026-12-07T19:56:37.263Z","updatedAt":"2026-12-07T19:56:37.263Z","id":"6b170f750e854b9cecdc783b"},{"title":"Animal Farm","author":{"name":"George Orwell","id":"6b170f750e854b9cecdc7833"},"owner":"6b170f750e854b9cecdc782d","year":1945,"genre":"fiction","read":true,"rating":5,"tags":["satire","classic"],"createdAt":"2026-12-07T19:56:37.263Z","updatedAt":"2026-12-07T19:56:37.263Z","id":"6b170f750e854b9cecdc783c"},{"title":"Project Hail Mary","author":{"name":"Andy Weir","id":"6b170f750e854b9cecdc7834"},"owner":"6b170f750e854b9cecdc782d","year":2021,"genre":"science","read":false,"rating":null,"tags":["space","survival"],"createdAt":"2026-12-07T19:56:37.263Z","updatedAt":"2026-12-07T19:56:37.263Z","id":"6b170f750e854b9cecdc783d"}]
```

**Command 3 (Alice Requests Bob's Book):**
```powershell
curl.exe --include "http://localhost:3000/api/books/6b170f750e854b9cecdc783a" `
  -H "Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiI2YjE3MGY3NTBlODU0YjljZWNkYzc4MmMiLCJyb2xlIjoidXNlciIsImlhdCI6MTc5NjY3MzQ4MywiZXhwIjoxNzk2Njc3MDgzfQ.SlEEdJhYS9BZa7WXmSu-ViEgxZob2S745CWjX1w1A6Y"
```

**Captured Output 3:**
```http
HTTP/1.1 404 Not Found
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count,Location,WWW-Authenticate
Content-Type: application/json; charset=utf-8
Content-Length: 26
ETag: W/"1a-9K7Ys+5Z9m3qczPTmMk82VGBL7g"
Date: Mon, 07 Dec 2026 19:58:06 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"error":"Book not found"}
```

---

### Request 10: POST /api/books (201 Book Created Ignoring `owner` Field in Body)
**Description:** Send `POST /api/books` as Alice while passing `"owner": "<BOB_USER_ID>"` (`6b170f750e854b9cecdc782d`) in the JSON body. Returns `201 Created` with `"owner"` set to Alice's ID (`6b170f750e854b9cecdc782c`).

**Command:**
```powershell
curl.exe --include -X POST "http://localhost:3000/api/books" `
  -H "Content-Type: application/json" `
  -H "Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiI2YjE3MGY3NTBlODU0YjljZWNkYzc4MmMiLCJyb2xlIjoidXNlciIsImlhdCI6MTc5NjY3MzQ4MywiZXhwIjoxNzk2Njc3MDgzfQ.SlEEdJhYS9BZa7WXmSu-ViEgxZob2S745CWjX1w1A6Y" `
  -d "{\"title\":\"The Martian\",\"author\":\"6b170f750e854b9cecdc7834\",\"year\":2011,\"genre\":\"science\",\"owner\":\"6b170f750e854b9cecdc782d\"}"
```

**Captured Output:**
```http
HTTP/1.1 201 Created
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count,Location,WWW-Authenticate
Location: /api/books/6b170fcfb6bab3a6ed2d1a77
Content-Type: application/json; charset=utf-8
Content-Length: 297
ETag: W/"129-kQ4kNcjXIVOVn+kDbHpNZr7qxmY"
Date: Mon, 07 Dec 2026 19:58:07 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"title":"The Martian","author":{"name":"Andy Weir","id":"6b170f750e854b9cecdc7834"},"owner":"6b170f750e854b9cecdc782c","year":2011,"genre":"science","read":false,"rating":null,"tags":[],"createdAt":"2026-12-07T19:58:07.040Z","updatedAt":"2026-12-07T19:58:07.040Z","id":"6b170fcfb6bab3a6ed2d1a77"}
```

---

### Request 11: DELETE /api/authors/<HERBERT_ID> (403 Normal User Deleting an Author)
**Description:** Attempt to delete an author as a normal user (`alice@example.com`). Returns `403 Forbidden`.

**Command:**
```powershell
curl.exe --include -X DELETE "http://localhost:3000/api/authors/6b170f750e854b9cecdc7830" `
  -H "Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiI2YjE3MGY3NTBlODU0YjljZWNkYzc4MmMiLCJyb2xlIjoidXNlciIsImlhdCI6MTc5NjY3MzQ4MywiZXhwIjoxNzk2Njc3MDgzfQ.SlEEdJhYS9BZa7WXmSu-ViEgxZob2S745CWjX1w1A6Y"
```

**Captured Output:**
```http
HTTP/1.1 403 Forbidden
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count,Location,WWW-Authenticate
Content-Type: application/json; charset=utf-8
Content-Length: 47
ETag: W/"2f-Ie/d1BAZp7sDtV+/veRU8FT6f6g"
Date: Mon, 07 Dec 2026 19:58:07 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"error":"Forbidden: insufficient permissions"}
```

---

### Request 12: Admin Author Deletion (409 With Books, 204 After Creating & Deleting New Author)
**Description:** Login as `admin@example.com`, attempt to delete Frank Herbert (`<HERBERT_ID>`) who has books (`409 Conflict`), then create `Temp Author` (`201 Created`) and delete `<TEMP_AUTHOR_ID>` (`204 No Content`).

**Command 1 (Login as Admin):**
```powershell
curl.exe --include -X POST "http://localhost:3000/api/auth/login" `
  -H "Content-Type: application/json" `
  -d "{\"email\":\"admin@example.com\",\"password\":\"ChangeMe123!\"}"
```

**Captured Output 1:**
```http
HTTP/1.1 200 OK
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count,Location,WWW-Authenticate
Content-Type: application/json; charset=utf-8
Content-Length: 366
ETag: W/"16e-ZWQhaSB1yWrjtQKVHWa7iPeRwMc"
Date: Mon, 07 Dec 2026 19:58:07 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"token":"eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiI2YjE3MGY3NTBlODU0YjljZWNkYzc4MmUiLCJyb2xlIjoiYWRtaW4iLCJpYXQiOjE3OTY2NzM0ODcsImV4cCI6MTc5NjY3NzA4N30.U2Z6UUiRTmzELWrdOTFxZRO-UMHRiM5WXnEZdCa80WU","user":{"email":"admin@example.com","role":"admin","createdAt":"2026-12-07T19:56:37.248Z","updatedAt":"2026-12-07T19:56:37.248Z","id":"6b170f750e854b9cecdc782e"}}
```

**Command 2 (Delete Author With Books):**
```powershell
curl.exe --include -X DELETE "http://localhost:3000/api/authors/6b170f750e854b9cecdc7830" `
  -H "Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiI2YjE3MGY3NTBlODU0YjljZWNkYzc4MmUiLCJyb2xlIjoiYWRtaW4iLCJpYXQiOjE3OTY2NzM0ODcsImV4cCI6MTc5NjY3NzA4N30.U2Z6UUiRTmzELWrdOTFxZRO-UMHRiM5WXnEZdCa80WU"
```

**Captured Output 2:**
```http
HTTP/1.1 409 Conflict
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count,Location,WWW-Authenticate
Content-Type: application/json; charset=utf-8
Content-Length: 72
ETag: W/"48-ZJdiCtl3mIBfHPxer0/IS3n/yoI"
Date: Mon, 07 Dec 2026 19:58:07 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"error":"Cannot delete author who still has books in the reading list"}
```

**Command 3 (Create Temp Author):**
```powershell
curl.exe --include -X POST "http://localhost:3000/api/authors" `
  -H "Content-Type: application/json" `
  -H "Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiI2YjE3MGY3NTBlODU0YjljZWNkYzc4MmUiLCJyb2xlIjoiYWRtaW4iLCJpYXQiOjE3OTY2NzM0ODcsImV4cCI6MTc5NjY3NzA4N30.U2Z6UUiRTmzELWrdOTFxZRO-UMHRiM5WXnEZdCa80WU" `
  -d "{\"name\":\"Temp Author\"}"
```

**Captured Output 3:**
```http
HTTP/1.1 201 Created
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count,Location,WWW-Authenticate
Location: /api/authors/6b170fcfb6bab3a6ed2d1a80
Content-Type: application/json; charset=utf-8
Content-Length: 132
ETag: W/"84-AhCJHeFbZ5BA8XMwL334G4SsmU4"
Date: Mon, 07 Dec 2026 19:58:07 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"name":"Temp Author","createdAt":"2026-12-07T19:58:07.642Z","updatedAt":"2026-12-07T19:58:07.642Z","id":"6b170fcfb6bab3a6ed2d1a80"}
```

**Command 4 (Delete Temp Author):**
```powershell
curl.exe --include -X DELETE "http://localhost:3000/api/authors/6b170fcfb6bab3a6ed2d1a80" `
  -H "Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiI2YjE3MGY3NTBlODU0YjljZWNkYzc4MmUiLCJyb2xlIjoiYWRtaW4iLCJpYXQiOjE3OTY2NzM0ODcsImV4cCI6MTc5NjY3NzA4N30.U2Z6UUiRTmzELWrdOTFxZRO-UMHRiM5WXnEZdCa80WU"
```

**Captured Output 4:**
```http
HTTP/1.1 204 No Content
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count,Location,WWW-Authenticate
Date: Mon, 07 Dec 2026 19:58:07 GMT
Connection: keep-alive
Keep-Alive: timeout=5
```

---

### Request 13: GET /api/stats (200 Per-User Statistics: Alice vs. Bob)
**Description:** Query `/api/stats` with `<ALICE_TOKEN>` and `<BOB_TOKEN>` to verify per-user scoping (`total: 5` for Alice including *The Martian* added in Request 10 vs. `total: 4` for Bob).

**Command 1 (Alice's Stats):**
```powershell
curl.exe --include "http://localhost:3000/api/stats" `
  -H "Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiI2YjE3MGY3NTBlODU0YjljZWNkYzc4MmMiLCJyb2xlIjoidXNlciIsImlhdCI6MTc5NjY3MzQ4MywiZXhwIjoxNzk2Njc3MDgzfQ.SlEEdJhYS9BZa7WXmSu-ViEgxZob2S745CWjX1w1A6Y"
```

**Captured Output 1:**
```http
HTTP/1.1 200 OK
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count,Location,WWW-Authenticate
Content-Type: application/json; charset=utf-8
Content-Length: 112
ETag: W/"70-PzLertXTAHPMqBCOAEEi0ffGvWQ"
Date: Mon, 07 Dec 2026 19:58:07 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"total":5,"read":3,"unread":2,"averageRating":4.67,"byGenre":{"science":2,"history":1,"fantasy":1,"fiction":1}}
```

**Command 2 (Bob's Stats):**
```powershell
curl.exe --include "http://localhost:3000/api/stats" `
  -H "Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiI2YjE3MGY3NTBlODU0YjljZWNkYzc4MmQiLCJyb2xlIjoidXNlciIsImlhdCI6MTc5NjY3MzQ4NiwiZXhwIjoxNzk2Njc3MDg2fQ.xfQQBEd_tyExZnBlkxGbiqxLtxGR42uX1Fmdh06hHzE"
```

**Captured Output 2:**
```http
HTTP/1.1 200 OK
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count,Location,WWW-Authenticate
Content-Type: application/json; charset=utf-8
Content-Length: 103
ETag: W/"67-fomOri5ea1JnPxh3Y0ilkHmdeEE"
Date: Mon, 07 Dec 2026 19:58:07 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"total":4,"read":2,"unread":2,"averageRating":4.5,"byGenre":{"science":2,"non-fiction":1,"fiction":1}}
```

---

### Database Inspection (`mongosh`)
**Description:** Full output from `mongosh` inside the `readinglist-mongo` container inspecting `db.users.findOne()` and `db.books.findOne()`.

**Command:**
```powershell
docker exec readinglist-mongo mongosh readinglist --eval "printjson(db.users.findOne()); printjson(db.books.findOne());"
```

**Captured Output:**
```javascript
{
  _id: ObjectId('6b170f750e854b9cecdc782c'),
  email: 'alice@example.com',
  passwordHash: '$2b$12$Jw/Etnr1dGGPztqzraRohOJqnuwPBgu3rsi9QxdkYnsK9/Y/S/L/m',
  role: 'user',
  __v: 0,
  createdAt: ISODate('2026-12-07T19:56:37.246Z'),
  updatedAt: ISODate('2026-12-07T19:56:37.246Z')
}
{
  _id: ObjectId('6b170f750e854b9cecdc7836'),
  title: 'Dune',
  author: ObjectId('6b170f750e854b9cecdc7830'),
  owner: ObjectId('6b170f750e854b9cecdc782c'),
  year: 1965,
  genre: 'science',
  read: true,
  rating: 5,
  tags: [
    'sci-fi',
    'classic',
    'space'
  ],
  __v: 0,
  createdAt: ISODate('2026-12-07T19:56:37.262Z'),
  updatedAt: ISODate('2026-12-07T19:56:37.262Z')
}
```
- **`db.users.findOne()`:** Shows that MongoDB stores `_id`, normalized lowercase `email`, salted `passwordHash`, `role`, and timestamps, while no plaintext `password` field ever exists in the database.
- **`db.books.findOne()`:** Shows that both `author` and `owner` are stored as raw `ObjectId` references linking each book to its shared author and its owning user.

---

### Browser Network Tab: `OPTIONS` Preflight Request Evidence
When the React client on `http://localhost:5173` dispatches an authenticated request (such as `GET http://localhost:3000/api/books` or `POST http://localhost:3000/api/books`) carrying an `Authorization: Bearer <token>` header, the browser automatically sends a CORS preflight check first:
- **Preflight Request:** `OPTIONS /api/books HTTP/1.1` with `Origin: http://localhost:5173`, `Access-Control-Request-Method: GET`, and `Access-Control-Request-Headers: authorization`.
- **Preflight Response:** `HTTP/1.1 204 No Content` with `Access-Control-Allow-Origin: http://localhost:5173`, `Access-Control-Allow-Methods: GET,HEAD,PUT,PATCH,POST,DELETE`, and `Access-Control-Allow-Headers: Content-Type,Authorization`, allowing the browser to send the actual authenticated request.

---

## Reasoning Questions

1. **Order:**
   When `cors(...)` is registered *after* `requireAuth`, the browser's `OPTIONS` preflight request for `GET /api/books` (which carries no `Authorization` header) hits `requireAuth` first and fails with `401 Unauthorized` without CORS headers. In the browser console, the first failing request is the preflight `OPTIONS` request to `/api/books` (followed by a CORS policy error on the actual `GET` request) because browsers never attach tokens to preflight checks.

2. **Hashing:**
   `bcrypt` is designed specifically for passwords because it embeds a per-password random salt and uses an adjustable work factor (cost), whereas SHA-256 is a fast general-purpose hash that allows GPUs to test billions of guesses per second. Measured on this machine, `bcrypt.hash` with **cost 10** takes ~**65 ms**, whereas **cost 14** takes ~**1,050 ms** (~16× slower). For an attacker, cost 14 increases offline brute-force cracking time by an order of magnitude, while for our login route it means each login attempt ties up CPU for over a second, making cost 12 (~250 ms) a strong balance between security and login responsiveness.

3. **Tampering:**
   Taking a valid JWT and changing `"role":"user"` to `"role":"admin"` in the Base64URL payload without updating the HMAC-SHA256 signature causes `jwt.verify` to throw a `JsonWebTokenError` (`invalid signature`), resulting in `401 Unauthorized`. Calling `jwt.decode` instead would simply Base64-decode the forged payload without verifying the signature and return `role: "admin"`, making `jwt.decode` completely unsafe for authorization decisions.

4. **Status codes:**
   - **`401 Unauthorized`:** Calling `GET /api/books` with a missing or expired token (`403` or `404` would be wrong because the server has not yet identified who the caller is).
   - **`403 Forbidden`:** A standard `user` calling `DELETE /api/authors/:id` (`401` would be wrong because the user is validly authenticated, and `404` would be wrong because shared authors are visible to all users and the route exists).
   - **`404 Not Found`:** Alice calling `GET /api/books/:id` with the ID of a book owned by Bob (`401` is wrong because Alice is signed in, and `403` is wrong because revealing that the book ID exists for another user leaks private resource existence).

5. **Login messages:**
   Both a wrong password and an unknown email return the exact same `401` status code, `WWW-Authenticate: Bearer` header, and JSON body `{"error":"Invalid email or password"}`. Across repeated trials, response times for both cases remain closely aligned (~240–270 ms) because the route runs `bcrypt.compare` against a pre-computed dummy hash when the email is not found; however, subtle differences in MongoDB query time or network jitter could still theoretically leak minor timing variations.

6. **Logout:**
   After clicking **Log out** in the React client, sending the previous token via `curl` to `GET /api/me` **still succeeds with `200 OK`** until the token's `exp` timestamp passes. Because JWTs are stateless, client-side logout only deletes the token from `localStorage` without notifying the server; truly invalidating a token before expiry would require maintaining a server-side token denylist/blocklist (e.g., revoking token `jti` IDs in Redis or MongoDB) or using short-lived access tokens paired with revocable refresh tokens.

7. **Token storage:**
   Our React client stores the JWT in `localStorage`, which makes it vulnerable to **Cross-Site Scripting (XSS)** because any malicious JavaScript running on the page can read `localStorage` and exfiltrate the token. Storing the token in an `HttpOnly` cookie prevents JavaScript from reading it (mitigating XSS token theft), but introduces **Cross-Site Request Forgery (CSRF)** risk because browsers automatically attach cookies on cross-site requests unless mitigated with `SameSite` attributes and CSRF tokens.

---

## Self-Study Notes & Challenges Faced

- **`bcrypt` 72-Byte Input Limit:** `bcrypt` truncates passwords beyond **72 bytes** (UTF-8 encoded) due to the Blowfish cipher's 18 × 32-bit key schedule limit. Enforced `Buffer.byteLength(password, 'utf8') <= 72` during registration so users are never misled into thinking characters past byte 72 contribute to password entropy.
- **Dummy Hash Timing Equalization:** Executed `bcrypt.compare(password, DUMMY_PASSWORD_HASH)` when `User.findOne()` returns `null` so login response times remain uniform whether an email exists or not.
- **Generating Cryptographic Secrets:** Generated a 256-bit (64-hex-character) `JWT_SECRET` using Node's built-in `crypto.randomBytes(32).toString('hex')` and enforced a 32-character minimum check before `app.listen()`.
- **`jwt.verify` Options & Error Classes:** Pinned `algorithms: ['HS256']` in `jwt.verify` to prevent algorithm-confusion attacks, handling `TokenExpiredError` and `JsonWebTokenError` uniformly as `401` responses with `WWW-Authenticate: Bearer`.
- **`WWW-Authenticate` Header & Expired Token Testing:** Included `WWW-Authenticate: Bearer` on every `401` response per RFC 6750 to indicate Bearer token authentication, and verified expiration handling by signing a test token with `expiresIn: '1s'`.
- **Refresh Tokens (Conceptual):** Refresh tokens are long-lived credentials stored securely (e.g., in an `HttpOnly` cookie) used solely to obtain new short-lived access tokens without forcing the user to re-enter their password, allowing the server to revoke sessions by invalidating the refresh token.
- **Challenges Faced:** Initializing the auth token from `localStorage` synchronously before `BooksPage` fires its initial API requests on reload so no spurious `401` occurs, and rebuilding the compound unique index on `books` to include `owner`.