# E-Commerce Store

A step-by-step full-stack store using HTML, CSS, Bootstrap, vanilla JavaScript,
Node.js, Express, and PostgreSQL.

## Initial setup

1. Install Node.js 20 or newer and PostgreSQL.
2. Create an empty PostgreSQL database named `ecommerce_store`.
3. Copy `.env.example` to `.env` and set `DATABASE_URL` and a unique
   `SESSION_SECRET`. Generate a secret with
   `node -e "console.log(require('node:crypto').randomBytes(48).toString('base64'))"`.
4. Install dependencies with `npm install`.
5. Apply the schema with `npm run db:migrate`.
6. Load the sample products with `npm run db:seed`.
7. Start the development server with `npm run dev`.
8. Open `http://localhost:3000` for the storefront or
   `http://localhost:3000/api/health` to verify the server is running.

The storefront currently uses the sample catalog in `public/data/products.json`.
Its cart is saved in the browser's local storage. Checkout remains disabled
until the frontend checkout flow is integrated. The seed command reads the
storefront catalog and only inserts products whose IDs are not already present.
The storefront will be connected to the database-backed product API in a later
stage.

## API

- `GET /api/products` returns the product catalog.
- `GET /api/products/:id` returns one product.
- `GET /api/categories` returns available categories.
- `POST /api/orders` creates an order in a stock-safe database transaction.
- `GET /api/orders/:reference` returns an order only to its owner.
- `POST /api/auth/register`, `/api/auth/login`, and `/api/auth/logout` manage
  customer sessions.
- `POST /api/auth/password-reset/request` requests a reset email.
- `POST /api/auth/password-reset/complete` validates a reset token and sets a
  new password.
- `GET /api/auth/me` returns the current customer.
- `GET /api/account` and `PATCH /api/account` read and update profile details.
- `PATCH /api/account/password` changes the password.
- `GET /api/account/orders` returns the signed-in customer's order history.

Order and account endpoints require an authenticated session. Mutating
authentication, account, and order requests require a CSRF token obtained from
`GET /api/auth/csrf-token`. Password-reset requests use generic responses to
avoid revealing whether an email belongs to an account. Reset tokens expire
after 30 minutes, are stored only as SHA-256 hashes, and are single-use.

Password-reset email delivery is disabled until SMTP is configured in `.env`.
Set `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, and `SMTP_FROM`; set both
`SMTP_USER` and `SMTP_PASSWORD` when the server requires authentication.
`APP_BASE_URL` must be the public application URL and use HTTPS in production.
When these settings are missing or invalid, the reset-request endpoint returns
a generic service-unavailable response and never returns a reset token.

Registration requires a 12-character password with at least three character
types. Passwords are bcrypt-hashed. Sessions are stored in PostgreSQL and use
HTTP-only, SameSite cookies; production cookies are secure-only. Remembered
sessions last up to 30 days, while standard sessions last up to 2 hours.

## Planned project structure

```text
public/
  *.html                  # Store, authentication, account, and order pages
  css/
  data/
  js/
src/
  app.js
  server.js
  config/
  controllers/
  errors/
  middleware/
  routes/
  services/
  utils/
  validators/
database/
  migrations/
scripts/
tests/
.env.example
package.json
```

## Implementation stages

1. Project scaffold and dependencies
2. Responsive storefront pages and persistent cart (complete)
3. PostgreSQL schema, migrations, and sample products
4. Product APIs and transactional order processing
5. Authentication, user accounts, and order history
6. Secure password-reset workflow (complete; SMTP must be configured)
7. Frontend/API integration and end-to-end testing
