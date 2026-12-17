# 📚 Library & Book Rental Management System

A full-stack **MERN** web application for browsing a book catalog, renting books through a cart, and managing the library as an admin. Built as a MERN stack assignment with a backend-first approach: the REST API is fully validated with **Zod**, secured with **JWT in httpOnly cookies**, stores cover images in **MongoDB GridFS**, and sends rental confirmation emails with **Nodemailer**.

![Node.js](https://img.shields.io/badge/Node.js-20%2B-339933?logo=node.js&logoColor=white)
![Express](https://img.shields.io/badge/Express-4-000000?logo=express)
![MongoDB](https://img.shields.io/badge/MongoDB-Mongoose-47A248?logo=mongodb&logoColor=white)
![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)
![Vite](https://img.shields.io/badge/Vite-8-646CFF?logo=vite&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4-06B6D4?logo=tailwindcss&logoColor=white)

---

## Table of contents

- [Features](#features)
- [Tech stack](#tech-stack)
- [Project structure](#project-structure)
- [Getting started](#getting-started)
- [Environment variables](#environment-variables)
- [Demo accounts](#demo-accounts)
- [How it works](#how-it-works)
- [API reference](#api-reference)
- [Frontend routes](#frontend-routes)
- [Manual test walkthrough](#manual-test-walkthrough)
- [Troubleshooting](#troubleshooting)
- [Assignment requirements checklist](#assignment-requirements-checklist)
- [Scripts](#scripts)
- [Possible improvements](#possible-improvements)

---

## Features

### For readers
- **Register / log in**, with passwords hashed using **bcrypt** (`bcryptjs`, cost factor 12).
- **Cookie-based JWT authentication** (httpOnly, `sameSite=lax`, `secure` in production).
- **Browse the catalog** with **search** (title, author, description), **filters** (category, format, availability) and **sorting**. Filters work together and are kept in the URL.
- **Pagination** (`?page=1&limit=10`).
- **Book detail page** with format picker and quantity selector.
- **Rental cart**:
  - works **without logging in** (guest carts, identified by an `x-guest-id` UUID header);
  - **saved per user** in MongoDB;
  - the guest cart is **merged into the user cart on login**;
  - update quantities, remove items, clear the cart.
- **Mock checkout**: flat rental fee per book, no real payment.
- **Rental orders** with a due date (default 14 days), total fee and a readable order ID such as `ORD-20261217-A1B2C3`.
- **Confirmation email** (Nodemailer) containing the order ID, rental date, due date, book titles, formats, quantities and total fee.
- **My rentals** page, order detail and **return books** (restores stock).

### For admins
- **Admin dashboard** with key counts.
- **Add, edit and delete books**, including **cover upload** (Multer, stored in GridFS).
- **View all orders** from every customer, filtered by status.

### Engineering highlights
- **Zod validation** for environment variables, request bodies, query strings and route params.
- **Consistent API response format** (`ApiResponse` / `ApiError`) and central error handling.
- **Stock safety**: stock is reserved with atomic `$inc` + `$gte` updates, so two users cannot rent the last copy, and it is rolled back if order creation fails.
- **Cover images live in MongoDB** (GridFS), not as external image URLs.
- **Email failures never fail an order** (the order is saved and `emailSent` is `false`).
- Order items store **snapshots** of title and author, so history survives book edits and deletions.
- Security basics: Helmet, CORS with credentials, JSON body size limit, hidden password field, regex-escaped search input.

---

## Tech stack

| Layer | Technology |
|---|---|
| Frontend | React 19, Vite, React Router 7, Tailwind CSS 4, Axios, react-hot-toast |
| Backend | Node.js, Express 4, Mongoose, Zod |
| Database | MongoDB (+ **GridFS** for cover images) |
| Auth | JWT in an httpOnly cookie, bcryptjs |
| Uploads | Multer (memory storage) → GridFS |
| Email | Nodemailer (SMTP, or an Ethereal test inbox in development) |
| Security / tooling | Helmet, CORS, cookie-parser, Morgan, Nodemon |

---

## Project structure

```
Library-Book-Rental-System/
├── backend/
│   ├── package.json
│   └── src/
│       ├── server.js              # connects to MongoDB, starts Express
│       ├── app.js                 # middleware, routes, error handling
│       ├── constants.js           # categories, formats, max quantity
│       ├── config/                # env.js (Zod-validated env), db.js (Mongo + GridFS bucket)
│       ├── models/                # User, Book, Cart, Order
│       ├── validators/            # Zod schemas: common, auth, book, cart, order
│       ├── middleware/            # auth, cartOwner, validate, upload, error handlers
│       ├── controllers/           # auth, book, cart, order
│       ├── routes/                # auth, book, cart, order
│       ├── services/email.js      # Nodemailer rental confirmation
│       ├── utils/                 # ApiError, ApiResponse, asyncHandler, gridfs, money, pagination
│       └── seed/                  # books.js (23 demo books), seed.js
└── frontend/
    ├── package.json
    ├── vite.config.js             # dev server + /api proxy
    └── src/
        ├── main.jsx, App.jsx
        ├── lib/                   # api (axios), guest id, constants, format, ui classes
        ├── context/               # AuthContext, CartContext
        ├── components/            # Navbar, BookCard, Pagination, ProtectedRoute, AdminRoute, ...
        └── pages/
            ├── Books, BookDetail, Cart, Checkout, Login, Register, Orders, OrderDetail, NotFound
            └── admin/             # AdminLayout, AdminDashboard, AdminBooks, AdminBookForm, AdminOrders
```

---

## Getting started

### Prerequisites

- **Node.js 20.19+** (required by Vite; Node 22 LTS recommended)
- **MongoDB** running locally (`mongodb://127.0.0.1:27017`) **or** a free [MongoDB Atlas](https://www.mongodb.com/atlas) cluster
- **Git**

### 1. Clone the repository

```bash
git clone https://github.com/Ekdvs/Library-Book-Rental-System.git
cd Library-Book-Rental-System
```

### 2. Backend setup

```bash
cd backend
npm install
```

Create `backend/.env` (see [Environment variables](#environment-variables)):

```env
NODE_ENV=development
PORT=5000
MONGO_URI=mongodb://127.0.0.1:27017/library_rental
JWT_SECRET=change_this_to_a_long_random_string_123456
JWT_EXPIRES_IN=1d
CLIENT_URL=http://localhost:5173

RENTAL_FEE_PER_BOOK=2
RENTAL_DAYS=14

# Leave SMTP_HOST empty to use a free Ethereal test inbox in development
SMTP_HOST=
SMTP_PORT=587
SMTP_SECURE=false
SMTP_USER=
SMTP_PASS=
EMAIL_FROM="Library <no-reply@library.local>"
```

Seed the database (23 books with generated SVG covers stored in GridFS, plus the demo accounts) and start the API:

```bash
npm run seed
npm run dev
```

The API runs at **http://localhost:5000**. Check it with `http://localhost:5000/api/health`.

> ⚠️ `npm run seed` **deletes all existing books, carts and orders** before inserting demo data. Do not run it against a database you care about.

### 3. Frontend setup

Open a second terminal:

```bash
cd frontend
npm install
npm run dev
```

The app runs at **http://localhost:5173**.

No frontend `.env` is needed in development. Vite proxies `/api` to `http://localhost:5000`, so the browser treats the API as same-origin. That is what makes the auth cookie and the `<img>` cover URLs work without extra CORS setup. If you change `vite.config.js`, restart the dev server.

---

## Environment variables

All backend variables are validated with Zod at startup. If one is invalid, the server prints the problem and exits.

| Variable | Required | Default | Description |
|---|---|---|---|
| `NODE_ENV` | no | `development` | `development`, `production` or `test`. Request logging (Morgan) is enabled in development. |
| `PORT` | no | `5000` | API port |
| `MONGO_URI` | **yes** | | MongoDB connection string |
| `JWT_SECRET` | **yes** | | At least 16 characters. Use a long random value in production. |
| `JWT_EXPIRES_IN` | no | `7d` | JWT lifetime. The auth cookie lasts **1 day**, so `1d` is recommended to keep them aligned. |
| `CLIENT_URL` | no | `http://localhost:5173` | Allowed CORS origin(s), comma-separated |
| `RENTAL_FEE_PER_BOOK` | no | `2` | Flat fee per book copy |
| `RENTAL_DAYS` | no | `14` | Rental period in days |
| `SMTP_HOST` | no | *(empty)* | Empty means use an Ethereal test inbox |
| `SMTP_PORT` | no | `587` | SMTP port |
| `SMTP_SECURE` | no | `false` | `true` for port 465 |
| `SMTP_USER` / `SMTP_PASS` | no | | SMTP credentials |
| `EMAIL_FROM` | no | `Library <no-reply@library.local>` | Sender shown in the email |

Optional frontend variables (production only):

| Variable | Description |
|---|---|
| `VITE_API_ORIGIN` | API origin when the frontend and API are on different domains (e.g. `https://api.example.com`). Leave empty in development. |
| `VITE_RENTAL_DAYS` | Only used to show the due date on the checkout page. It should match the backend `RENTAL_DAYS`. |

### Sending real emails (Gmail example)

```env
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_SECURE=false
SMTP_USER=your.address@gmail.com
SMTP_PASS=your_16_char_app_password   # Google Account → Security → App passwords
EMAIL_FROM="Library <your.address@gmail.com>"
```

### Testing email without SMTP

With `SMTP_HOST` empty, the backend creates an **Ethereal** test account on first use. After checkout, the API response includes `emailPreviewUrl`, and the order confirmation page shows an **"Open the test email (dev only)"** link. No real email is delivered.

---

## Demo accounts

Created by `npm run seed`:

| Role | Email | Password |
|---|---|---|
| Admin | `admin@library.com` | `Admin1234` |
| User | `demo@library.com` | `Demo1234` |

To promote an account you registered yourself, run this in `mongosh`, then refresh the page:

```js
use library_rental
db.users.updateOne({ email: "you@example.com" }, { $set: { role: "admin" } })
```

> Change or remove the demo accounts before deploying anywhere public.

---

## How it works

### Architecture

```mermaid
flowchart LR
    B[Browser<br/>React + Vite] -- "/api (proxy in dev)" --> E[Express API]
    E --> M[(MongoDB<br/>users, books, carts, orders)]
    E --> G[(GridFS<br/>covers bucket)]
    E --> S[Nodemailer<br/>SMTP / Ethereal]
```

### Authentication

1. `POST /api/auth/login` verifies the password with bcrypt and sets a signed JWT in an **httpOnly cookie** named `token`.
2. The browser sends the cookie automatically (Axios uses `withCredentials: true`). JavaScript cannot read it, which protects it from XSS token theft.
3. On page load the frontend calls `GET /api/auth/me` to restore the session.
4. `POST /api/auth/register` creates the account only; the frontend then logs in automatically.
5. `GET /api/auth/logout` clears the cookie.
6. The `protect` middleware also accepts an `Authorization: Bearer <token>` header, which is handy for Postman.

Roles are `user` and `admin`. Admin-only routes use `restrictTo("admin")` on the backend; the frontend `AdminRoute` only hides the pages.

### Guest cart and merge

- On first visit the frontend creates `crypto.randomUUID()`, stores it in `localStorage` and sends it on every request as `x-guest-id`.
- Guests get a cart document keyed by that ID (auto-deleted after 30 days of inactivity).
- After login, `POST /api/cart/merge` moves the guest items into the user's cart. Quantities are capped by stock and by `MAX_QTY_PER_ITEM` (10), and the guest cart is deleted.

### Checkout and stock safety

1. Load the user's cart and validate every line (book still exists, format still offered, enough copies). All problems are returned together as `409` with `details`.
2. Reserve stock per book with `updateOne({ availableCopies: { $gte: qty } }, { $inc: { availableCopies: -qty } })`. If any reservation fails, the ones already taken are restored.
3. Create the order with `dueDate = now + RENTAL_DAYS` and `totalFee = Σ feePerBook × quantity`.
4. Empty the cart.
5. Send the confirmation email. A failure is logged and `emailSent` stays `false`; the order is still valid.

Returning an order sets its status to `returned` and adds the copies back to stock. A second return attempt gets `409`.

This approach does not need MongoDB transactions, so it runs on a plain standalone MongoDB.

### Cover images (Multer + GridFS)

- Admin uploads go through Multer with **memory storage** (JPEG, PNG, WEBP or GIF, max **2 MB**).
- The buffer is streamed into a GridFS bucket named `covers`. The book stores only the file's ObjectId.
- `GET /api/books/:id/cover` streams the image back with the right headers. The frontend uses the `coverUrl` field (`/api/books/<id>/cover`).
- Replacing a cover deletes the old file; deleting a book deletes its cover and removes it from all carts.
- Seeded books get generated SVG covers uploaded the same way.

### Validation

Every route that takes input is guarded by the `validate({ params, query, body })` middleware with Zod schemas. Failures return `400` with a list of `{ field, message }` entries. Multer runs **before** validation on upload routes so text fields in `multipart/form-data` are parsed first.

---

## API reference

Base URL: `http://localhost:5000/api`

### Response format

Successful responses:

```json
{
  "statusCode": 200,
  "message": "Books retrieved successfully",
  "error": false,
  "success": true,
  "data": [],
  "meta": { "page": 1, "limit": 10, "total": 23, "totalPages": 3, "hasNext": true, "hasPrev": false }
}
```

`meta` is only present on paginated lists. Error responses contain `success: false`, a `message`, and sometimes `details`:

```json
{
  "success": false,
  "message": "Validation failed",
  "details": [{ "field": "body.password", "message": "Password must be at least 8 characters" }]
}
```

### Endpoints

| Method | Endpoint | Access | Description |
|---|---|---|---|
| GET | `/health` | public | Health check |
| **Auth** | | | |
| POST | `/auth/register` | public | `{ name, email, password }`. Password: 8–72 chars with a letter and a number. |
| POST | `/auth/login` | public | `{ email, password }`. Sets the `token` cookie. |
| GET | `/auth/me` | user | Current user |
| GET | `/auth/logout` | user | Clears the cookie |
| **Books** | | | |
| GET | `/books` | public | Search, filter, sort, paginate (see below) |
| GET | `/books/:id` | public | Book detail |
| GET | `/books/:id/cover` | public | Streams the cover image from GridFS |
| POST | `/books` | admin | `multipart/form-data`: `cover` (file) + `title`, `author`, `description`, `category`, `formats`, `availableCopies` |
| PUT | `/books/:id` | admin | Same fields, all optional; `cover` optional |
| DELETE | `/books/:id` | admin | Deletes the book, its cover, and removes it from carts |
| **Cart** (guest: send `x-guest-id`; logged in: cookie) | | | |
| GET | `/cart` | guest / user | Get the cart with totals |
| POST | `/cart/items` | guest / user | `{ bookId, format, quantity }` |
| PATCH | `/cart/items/:itemId` | guest / user | `{ quantity }` |
| DELETE | `/cart/items/:itemId` | guest / user | Remove an item |
| DELETE | `/cart` | guest / user | Clear the cart |
| POST | `/cart/merge` | user + `x-guest-id` | Merge the guest cart into the user cart |
| **Orders** | | | |
| POST | `/orders/checkout` | user | Mock checkout, creates the order, sends the email |
| GET | `/orders` | user | My orders (`?page=&limit=`) |
| GET | `/orders/:id` | user / admin | Order by `orderId` (e.g. `ORD-…`) or Mongo id |
| PATCH | `/orders/:id/return` | user / admin | Mark returned and restore stock |
| GET | `/orders/admin/all` | admin | All orders (`?status=rented\|returned&page=&limit=`) |

### `GET /books` query parameters

| Param | Values | Default |
|---|---|---|
| `search` | text, matched against title, author and description | |
| `category` | `Fiction`, `Non-Fiction`, `Academic`, `Comics` | |
| `format` | `Hardcover`, `Paperback`, `E-Book` | |
| `availability` | `available` or `all` | `all` |
| `sort` | `title`, `-title`, `author`, `-author`, `newest` | `title` |
| `page` | integer ≥ 1 | `1` |
| `limit` | 1–50 | `10` |

All filters can be combined, for example:

```
GET /api/books?search=the&category=Fiction&format=Paperback&availability=available&page=1&limit=5
```

When nothing matches, or the page is beyond the last one, the list endpoint returns **404** with a message. The frontend treats that as an empty result.

### Quick test with curl

```bash
# Login (stores the cookie in cookies.txt)
curl -c cookies.txt -X POST http://localhost:5000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"demo@library.com","password":"Demo1234"}'

# Add to cart as a guest
GUEST=$(uuidgen)
curl -X POST http://localhost:5000/api/cart/items \
  -H "Content-Type: application/json" -H "x-guest-id: $GUEST" \
  -d '{"bookId":"<BOOK_ID>","format":"Paperback","quantity":2}'

# Merge the guest cart, then check out
curl -b cookies.txt -X POST http://localhost:5000/api/cart/merge -H "x-guest-id: $GUEST"
curl -b cookies.txt -X POST http://localhost:5000/api/orders/checkout
```

In Postman, log in first and Postman keeps the cookie per domain. Alternatively, send `Authorization: Bearer <token>`.

---

## Frontend routes

| Path | Access | Page |
|---|---|---|
| `/` | public | Catalog with search, filters, sort and pagination |
| `/books/:id` | public | Book detail, format and quantity, add to cart |
| `/cart` | public | Rental cart |
| `/login`, `/register` | public | Authentication |
| `/checkout` | user | Order review and confirmation |
| `/orders` | user | My rentals |
| `/orders/:id` | user | Order detail, return books |
| `/admin` | admin | Dashboard |
| `/admin/books` | admin | Manage books (search, edit, delete) |
| `/admin/books/new` | admin | Add a book with cover upload |
| `/admin/books/:id/edit` | admin | Edit a book |
| `/admin/orders` | admin | All orders |

---

## Manual test walkthrough

1. **Browse as a guest.** Combine search, category, format and "Available only", then page through the results. Refresh the page and use the back button; the filters stay in the URL.
2. **Guest cart.** Open a book, choose a format and quantity, and add it. The navbar badge updates without logging in.
3. **Login and merge.** Log in as `demo@library.com`. Your guest items should still be in the cart.
4. **Checkout.** Click *Proceed to checkout*, then *Confirm rental*. Open the test email link on the order page.
5. **Return.** Click *Return books*. The catalog's available count goes back up.
6. **Admin.** Log in as `admin@library.com`, open **Admin → + Add book**, upload a cover, and confirm the book appears in the catalog.
7. **Edge cases.** Try renting an out-of-stock book ("Dune" and "Watchmen" are seeded with 0 copies), registering with a weak password, or opening `/admin` as a normal user.

---

## Troubleshooting

| Problem | Likely cause and fix |
|---|---|
| Server exits with "Invalid environment variables" | A required variable is missing or invalid. `MONGO_URI` is required and `JWT_SECRET` must be at least 16 characters. |
| `ECONNREFUSED` to MongoDB | MongoDB is not running, or `MONGO_URI` is wrong. For Atlas, allow your IP in Network Access. |
| Book covers show as broken images | Open `http://localhost:5000/api/books/<id>/cover`. If the response is `Content-Type: application/octet-stream`, the content type was not saved with the GridFS file. Newer MongoDB drivers ignore the top-level `contentType` option of `openUploadStream`. Store it in `metadata` and read it back in `getCover` (with a filename-extension fallback), then re-seed or re-upload. |
| Covers do not load at all (HTML returned) | The Vite proxy is not active. Restart `npm run dev` in `frontend/`, and leave `VITE_API_ORIGIN` empty in development. |
| Logged in, but `/auth/me` returns 401 | The browser is not sending the cookie. Use the Vite dev server (`localhost:5173`) rather than calling the API on another origin, and confirm `withCredentials` is enabled. |
| Cart returns 400 "valid UUID" | The `x-guest-id` header is missing. The app's Axios instance adds it automatically; add it yourself when using curl or Postman. |
| Edited book cover still shows the old image | Covers are cached for 1 hour by the API. The frontend appends `?v=<updatedAt>` to cover URLs to bypass that. |
| Checkout works but no email arrives | With no `SMTP_HOST`, mail goes to an Ethereal test inbox. Use the preview link on the order page. For real delivery, set the `SMTP_*` variables. |
| Second order of the day fails with a duplicate key error | The `orderId` must include a random suffix (`ORD-YYYYMMDD-XXXXXX`) because the field is unique. |
| Different domains in production | Set `VITE_API_ORIGIN`, set `CLIENT_URL` to the exact frontend origin, and change the cookie to `sameSite: "none"` with `secure: true` (HTTPS required). |

---

## Assignment requirements checklist

| Requirement | Status |
|---|---|
| Register and log in (name, email, password) | ✅ |
| Passwords hashed with bcrypt | ✅ (`bcryptjs`) |
| JWT authentication for protected routes | ✅ (httpOnly cookie, Bearer header also accepted) |
| Seeded catalog with at least 20 books | ✅ 23 books across Fiction, Non-Fiction, Academic and Comics |
| Book fields: title, author, description, cover, category, format, available copies | ✅ |
| Covers uploaded via Multer and stored in GridFS | ✅ |
| Book detail page | ✅ |
| Search by title, author and description | ✅ |
| Filter by category, format and availability, combined | ✅ |
| Pagination (`?page=1&limit=10`) | ✅ |
| Cart with format selection, quantity updates and removal | ✅ |
| Cart saved per user | ✅ |
| Add to cart without logging in | ✅ (guest cart + merge on login) |
| Mock checkout with flat fee | ✅ |
| Orders saved with user, books (format and quantity), due date, total fee and order date | ✅ |
| Confirmation email via Nodemailer (summary, order ID, rental date, due date) | ✅ |
| Basic functional React frontend | ✅ |
| Zod validation | ✅ |

---

## Scripts

**Backend** (`backend/`)

| Command | Description |
|---|---|
| `npm run dev` | Start the API with Nodemon |
| `npm start` | Start the API with Node |
| `npm run seed` | Reset and seed books, covers and demo users |

**Frontend** (`frontend/`)

| Command | Description |
|---|---|
| `npm run dev` | Start the Vite dev server |
| `npm run build` | Production build into `dist/` |
| `npm run preview` | Preview the production build |
| `npm run lint` | Run ESLint |

---

## Possible improvements

- Automated tests (Jest + Supertest) for checkout and stock logic
- Late fees for overdue rentals and overdue reminder emails
- Rate limiting on auth routes (`express-rate-limit`)
- Image resizing and thumbnails for uploaded covers
- Book reviews and ratings, wishlists
- Admin user management and role changes in the UI
- Docker Compose setup (API, frontend, MongoDB)

---

## Author

**Ekdvs**: [github.com/Ekdvs](https://github.com/Ekdvs)

Built as a MERN stack assignment: *Library & Book Rental Management System*.