# Reading List Application

A full-stack Reading List management web application built with **React (Vite)** on the frontend and **Express 5 (Node.js)** on the backend, backed by **MongoDB (Mongoose)** for persistence. Users can search, filter, sort, add, edit, rate, and delete books and authors with live library statistics.

---

## Project Structure

```text
assignment9/
├── client/                 # React + Vite frontend
│   ├── src/
│   │   ├── api/            # Fetch API wrapper functions (books.js, authors.js, request.js)
│   │   ├── components/     # UI components (StatsPanel, BookForm, BookItem)
│   │   ├── App.jsx         # Main application state and views
│   │   └── main.jsx        # React entry point
│   ├── .env.example        # Environment variable template
│   └── package.json
├── server/                 # Express 5 REST API backend
│   ├── models/             # Mongoose data models (Author.js, Book.js)
│   ├── seed.js             # Database reset and initial seed script
│   ├── server.js           # Express API routes and middleware
│   ├── .env.example        # Backend environment variable template
│   └── package.json
├── compose.yaml            # Docker Compose definition for MongoDB 8 container
├── .gitignore
└── README.md
```

---

## Prerequisites

- **Node.js** (v18 or higher)
- **npm**
- **Docker** & **Docker Compose**

---

## Setup & Running Instructions

### 1. Start the MongoDB Container
From the repository root, start the MongoDB Docker container in detached mode:
```bash
docker compose up -d
```

### 2. Seed and Start the Backend Server
Navigate to the `server/` directory, install dependencies, seed the initial dataset, and start the API server:
```bash
cd assignment9/server
npm install
npm run seed
npm start
```
The API server will run on `http://localhost:3000`.

### 3. Configure & Start the Frontend Client
In a new terminal window, navigate to the `client/` directory, copy the environment file template, install dependencies, and start the Vite development server:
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
| Variable | Default Value | Description |
|---|---|---|
| `PORT` | `3000` | Port for Express server |
| `CLIENT_ORIGIN` | `http://localhost:5173` | Allowed CORS frontend origin |
| `MONGODB_URI` | `mongodb://127.0.0.1:27017/readinglist` | MongoDB connection URI |

### Client (`client/.env`)
| Variable | Default Value | Description |
|---|---|---|
| `VITE_API_URL` | `http://localhost:3000` | Base URL for the Express backend API |

---

## API Endpoints Reference

### Authors
| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/api/authors` | Retrieve all authors sorted alphabetically by name |
| `GET` | `/api/authors/:id` | Retrieve a single author by ID |
| `POST` | `/api/authors` | Create a new author (returns `201 Created` with `Location` header) |
| `PATCH` | `/api/authors/:id` | Partially update an existing author |
| `DELETE` | `/api/authors/:id` | Delete an author (`409 Conflict` if author still has associated books) |

### Books
| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/api/books` | Retrieve books with filtering (`genre`, `read`, `author`, `tag`, `q`), sorting, and pagination (`limit`, `page`), exposing `X-Total-Count` |
| `GET` | `/api/books/:id` | Retrieve a single book by ID with populated author |
| `POST` | `/api/books` | Create a new book entry (returns `201 Created` with `Location` header) |
| `PUT` | `/api/books/:id` | Fully replace an existing book record |
| `PATCH` | `/api/books/:id` | Partially update a book record |
| `DELETE` | `/api/books/:id` | Delete a book by ID (returns `204 No Content`) |

### Statistics
| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/api/stats` | Retrieve total, read, unread counts, average rating, and genre breakdown |

---

## Testing Evidence

Automated verification of API endpoints using `curl.exe --include` on Windows PowerShell against the seeded database (`npm run seed`), followed by `mongosh` inspection.

- **Captured `<AUTHOR_ID>` (Frank Herbert):** `6b0d690d638cd82416c1d7ab`
- **Captured `<BOOK_ID>` (*Dune*):** `6b0d690d638cd82416c1d7b0`
- **Captured `<UNREAD_BOOK_ID>` (*Project Hail Mary*):** `6b0d690d638cd82416c1d7b7`
- **Captured `<NEW_BOOK_ID>` (*Children of Dune*):** `6b0d690dbd8292a387ffa384`

---

### Request 1: GET /api/books?genre=science&sort=year&order=desc
**Description:** Filter books by genre (`science`) and sort by publication year descending. Returns `200 OK` with `X-Total-Count: 3` header.

**Command:**
```powershell
curl.exe --include "http://localhost:3000/api/books?genre=science&sort=year&order=desc"
```

**Captured Output:**
```http
HTTP/1.1 200 OK
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count,Location
X-Total-Count: 3
Content-Type: application/json; charset=utf-8
Content-Length: 851
ETag: W/"353-ydBQaQginVjixFXcP6CjV7rFcVs"
Date: Mon, 30 Nov 2026 12:16:13 GMT
Connection: keep-alive
Keep-Alive: timeout=5

[{"title":"Project Hail Mary","author":{"name":"Andy Weir","id":"6b0d690d638cd82416c1d7af"},"year":2021,"genre":"science","read":false,"rating":null,"tags":["space","survival"],"createdAt":"2026-11-30T12:16:13.091Z","updatedAt":"2026-11-30T12:16:13.091Z","id":"6b0d690d638cd82416c1d7b7"},{"title":"Dune Messiah","author":{"name":"Frank Herbert","id":"6b0d690d638cd82416c1d7ab"},"year":1969,"genre":"science","read":true,"rating":4,"tags":["sci-fi","sequel"],"createdAt":"2026-11-30T12:16:13.091Z","updatedAt":"2026-11-30T12:16:13.091Z","id":"6b0d690d638cd82416c1d7b1"},{"title":"Dune","author":{"name":"Frank Herbert","id":"6b0d690d638cd82416c1d7ab"},"year":1965,"genre":"science","read":true,"rating":5,"tags":["sci-fi","classic","space"],"createdAt":"2026-11-30T12:16:13.090Z","updatedAt":"2026-11-30T12:16:13.090Z","id":"6b0d690d638cd82416c1d7b0"}]
```

---

### Request 2: GET /api/stats (Before Changes)
**Description:** Retrieve initial library statistics before mutations (`total: 8`, `read: 5`, `unread: 3`, `averageRating: 4.6`).

**Command:**
```powershell
curl.exe --include "http://localhost:3000/api/stats"
```

**Captured Output:**
```http
HTTP/1.1 200 OK
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count,Location
Content-Type: application/json; charset=utf-8
Content-Length: 127
ETag: W/"7f-/u7Yajv4zmH0k1K0JChYriMUafg"
Date: Mon, 30 Nov 2026 12:16:13 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"total":8,"read":5,"unread":3,"averageRating":4.6,"byGenre":{"science":3,"history":1,"non-fiction":1,"fantasy":1,"fiction":2}}
```

---

### Request 3: GET /api/books/<BOOK_ID>
**Description:** Retrieve a single book (*Dune*) by its ObjectId with populated author details.

**Command:**
```powershell
curl.exe --include "http://localhost:3000/api/books/6b0d690d638cd82416c1d7b0"
```

**Captured Output:**
```http
HTTP/1.1 200 OK
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count,Location
Content-Type: application/json; charset=utf-8
Content-Length: 281
ETag: W/"119-4PUFmw2izhVFlqN0AS+lhBmhkm0"
Date: Mon, 30 Nov 2026 12:16:13 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"title":"Dune","author":{"name":"Frank Herbert","id":"6b0d690d638cd82416c1d7ab"},"year":1965,"genre":"science","read":true,"rating":5,"tags":["sci-fi","classic","space"],"createdAt":"2026-11-30T12:16:13.090Z","updatedAt":"2026-11-30T12:16:13.090Z","id":"6b0d690d638cd82416c1d7b0"}
```

---

### Request 4: POST /api/books (Create "Children of Dune")
**Description:** Create a new book (*Children of Dune*) referencing Frank Herbert (`<AUTHOR_ID>`). Returns `201 Created` with `Location` header; captures `<NEW_BOOK_ID>`.

**Command:**
```powershell
curl.exe --include -X POST "http://localhost:3000/api/books" `
  -H "Content-Type: application/json" `
  -d "{\"title\":\"Children of Dune\",\"author\":\"6b0d690d638cd82416c1d7ab\",\"year\":1976,\"genre\":\"science\",\"read\":true,\"rating\":5,\"tags\":[\"sci-fi\",\"classic\"]}"
```

**Captured Output:**
```http
HTTP/1.1 201 Created
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count,Location
Location: /api/books/6b0d690dbd8292a387ffa384
Content-Type: application/json; charset=utf-8
Content-Length: 285
ETag: W/"11d-dXV7zzsGBv88fS8kUAIeYSJ5NNc"
Date: Mon, 30 Nov 2026 12:16:13 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"title":"Children of Dune","author":{"name":"Frank Herbert","id":"6b0d690d638cd82416c1d7ab"},"year":1976,"genre":"science","read":true,"rating":5,"tags":["sci-fi","classic"],"createdAt":"2026-11-30T12:16:13.437Z","updatedAt":"2026-11-30T12:16:13.437Z","id":"6b0d690dbd8292a387ffa384"}
```

---

### Request 5: POST /api/books (Invalid Body)
**Description:** Send an invalid book payload (`title: ""`, `year: 900`, `genre: "invalid"`). Returns `400 Bad Request` with an array of validation details.

**Command:**
```powershell
curl.exe --include -X POST "http://localhost:3000/api/books" `
  -H "Content-Type: application/json" `
  -d "{\"title\":\"\",\"year\":900,\"genre\":\"invalid\"}"
```

**Captured Output:**
```http
HTTP/1.1 400 Bad Request
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count,Location
Content-Type: application/json; charset=utf-8
Content-Length: 190
ETag: W/"be-l/kfvVy1ZdL8xpzPjmJiXY0tibs"
Date: Mon, 30 Nov 2026 12:16:13 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"error":"Validation failed","details":["Author is required","Title is required","Year must be at least 1000","Genre must be one of: fiction, non-fiction, science, history, fantasy, other"]}
```

---

### Request 6: PATCH /api/books/<UNREAD_BOOK_ID> (Rating on Unread Book)
**Description:** Attempt to update rating to `5` on an unread book (*Project Hail Mary*). Returns `400 Bad Request` per schema validation rule.

**Command:**
```powershell
curl.exe --include -X PATCH "http://localhost:3000/api/books/6b0d690d638cd82416c1d7b7" `
  -H "Content-Type: application/json" `
  -d "{\"rating\":5}"
```

**Captured Output:**
```http
HTTP/1.1 400 Bad Request
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count,Location
Content-Type: application/json; charset=utf-8
Content-Length: 98
ETag: W/"62-aO7lPJN9MvIWCodNlNYU2FcnoiM"
Date: Mon, 30 Nov 2026 12:16:13 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"error":"Validation failed","details":["Rating can only be set when the book is marked as read"]}
```

---

### Request 7: GET /api/books/not-a-valid-id (Malformed ID)
**Description:** Pass a non-ObjectId string (`not-a-valid-id`) as path parameter. Returns `400 Bad Request`.

**Command:**
```powershell
curl.exe --include "http://localhost:3000/api/books/not-a-valid-id"
```

**Captured Output:**
```http
HTTP/1.1 400 Bad Request
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count,Location
Content-Type: application/json; charset=utf-8
Content-Length: 34
ETag: W/"22-VSLYtpubZbkUSymd1qbonHjVy+w"
Date: Mon, 30 Nov 2026 12:16:13 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"error":"Invalid book ID format"}
```

---

### Request 8: GET /api/books/000000000000000000000000 (Non-existent ID)
**Description:** Pass a valid 24-character hexadecimal ObjectId that does not exist in the database. Returns `404 Not Found`.

**Command:**
```powershell
curl.exe --include "http://localhost:3000/api/books/000000000000000000000000"
```

**Captured Output:**
```http
HTTP/1.1 404 Not Found
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count,Location
Content-Type: application/json; charset=utf-8
Content-Length: 26
ETag: W/"1a-9K7Ys+5Z9m3qczPTmMk82VGBL7g"
Date: Mon, 30 Nov 2026 12:16:13 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"error":"Book not found"}
```

---

### Request 9: POST /api/books (Non-existent Author ID)
**Description:** Attempt to create a book referencing a non-existent author ObjectId (`000000000000000000000000`). Returns `400 Bad Request` enforcing referential integrity.

**Command:**
```powershell
curl.exe --include -X POST "http://localhost:3000/api/books" `
  -H "Content-Type: application/json" `
  -d "{\"title\":\"Ghost Book\",\"author\":\"000000000000000000000000\",\"year\":2020}"
```

**Captured Output:**
```http
HTTP/1.1 400 Bad Request
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count,Location
Content-Type: application/json; charset=utf-8
Content-Length: 44
ETag: W/"2c-N91MBTBU4SWgKjOhc+ObZj6P4Rs"
Date: Mon, 30 Nov 2026 12:16:13 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"error":"Referenced author does not exist"}
```

---

### Request 10: POST /api/books (Duplicate Key Conflict)
**Description:** Attempt to create duplicate *"Children of Dune"* with the same title and Frank Herbert (`<AUTHOR_ID>`). Returns `409 Conflict` via the unique compound index `title_1_author_1`.

**Command:**
```powershell
curl.exe --include -X POST "http://localhost:3000/api/books" `
  -H "Content-Type: application/json" `
  -d "{\"title\":\"Children of Dune\",\"author\":\"6b0d690d638cd82416c1d7ab\",\"year\":1976,\"genre\":\"science\",\"read\":true,\"rating\":5,\"tags\":[\"sci-fi\",\"classic\"]}"
```

**Captured Output:**
```http
HTTP/1.1 409 Conflict
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count,Location
Content-Type: application/json; charset=utf-8
Content-Length: 45
ETag: W/"2d-4PGYNuGQV7/JhNvg4bj1Xwvohgw"
Date: Mon, 30 Nov 2026 12:16:13 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"error":"Duplicate resource already exists"}
```

---

### Request 11: DELETE /api/authors/<AUTHOR_ID> (Delete Author with Associated Books)
**Description:** Attempt to delete Frank Herbert (`<AUTHOR_ID>`), who still has associated books in the library. Returns `409 Conflict` enforcing referential integrity.

**Command:**
```powershell
curl.exe --include -X DELETE "http://localhost:3000/api/authors/6b0d690d638cd82416c1d7ab"
```

**Captured Output:**
```http
HTTP/1.1 409 Conflict
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count,Location
Content-Type: application/json; charset=utf-8
Content-Length: 72
ETag: W/"48-ZJdiCtl3mIBfHPxer0/IS3n/yoI"
Date: Mon, 30 Nov 2026 12:16:13 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"error":"Cannot delete author who still has books in the reading list"}
```

---

### Request 12: DELETE /api/books/<NEW_BOOK_ID> (204 No Content, then 404 Not Found)
**Description:** Delete the created book (*Children of Dune*). First request succeeds with `204 No Content`. Immediate second request returns `404 Not Found`.

**Command 1 (First DELETE):**
```powershell
curl.exe --include -X DELETE "http://localhost:3000/api/books/6b0d690dbd8292a387ffa384"
```

**Captured Output 1:**
```http
HTTP/1.1 204 No Content
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count,Location
Date: Mon, 30 Nov 2026 12:16:13 GMT
Connection: keep-alive
Keep-Alive: timeout=5
```

**Command 2 (Second DELETE):**
```powershell
curl.exe --include -X DELETE "http://localhost:3000/api/books/6b0d690dbd8292a387ffa384"
```

**Captured Output 2:**
```http
HTTP/1.1 404 Not Found
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count,Location
Content-Type: application/json; charset=utf-8
Content-Length: 26
ETag: W/"1a-9K7Ys+5Z9m3qczPTmMk82VGBL7g"
Date: Mon, 30 Nov 2026 12:16:13 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"error":"Book not found"}
```

---

### Request 13: GET /api/stats (After Changes)
**Description:** Retrieve library statistics after changes and cleanup. Verifies that the dataset remains consistent with the initial seeded collection.

**Command:**
```powershell
curl.exe --include "http://localhost:3000/api/stats"
```

**Captured Output:**
```http
HTTP/1.1 200 OK
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count,Location
Content-Type: application/json; charset=utf-8
Content-Length: 127
ETag: W/"7f-/u7Yajv4zmH0k1K0JChYriMUafg"
Date: Mon, 30 Nov 2026 12:16:13 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"total":8,"read":5,"unread":3,"averageRating":4.6,"byGenre":{"science":3,"history":1,"non-fiction":1,"fantasy":1,"fiction":2}}
```

---

### Database Inspection (mongosh)
**Description:** Full output from `mongosh` inside the `readinglist-mongo` container inspecting `db.books.findOne()`, `db.authors.findOne()`, and `db.books.getIndexes()`.

**Command:**
```powershell
docker exec readinglist-mongo mongosh readinglist --eval "printjson(db.books.findOne()); printjson(db.authors.findOne()); printjson(db.books.getIndexes());"
```

**Captured Output:**
```javascript
{
  _id: ObjectId('6b0d690d638cd82416c1d7b0'),
  title: 'Dune',
  author: ObjectId('6b0d690d638cd82416c1d7ab'),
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
  createdAt: ISODate('2026-11-30T12:16:13.090Z'),
  updatedAt: ISODate('2026-11-30T12:16:13.090Z')
}
{
  _id: ObjectId('6b0d690d638cd82416c1d7ab'),
  name: 'Frank Herbert',
  born: 1920,
  __v: 0,
  createdAt: ISODate('2026-11-30T12:16:13.076Z'),
  updatedAt: ISODate('2026-11-30T12:16:13.076Z')
}
[
  {
    v: 2,
    key: {
      _id: 1
    },
    name: '_id_'
  },
  {
    v: 2,
    key: {
      title: 1,
      author: 1
    },
    name: 'title_1_author_1',
    unique: true,
    collation: {
      locale: 'en',
      caseLevel: false,
      caseFirst: 'off',
      strength: 2,
      numericOrdering: false,
      alternate: 'non-ignorable',
      maxVariable: 'punct',
      normalization: false,
      backwards: false,
      version: '57.1'
    }
  }
]
```
