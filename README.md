# Tenda E-commerce Store

A step-by-step full-stack store using HTML, CSS, Bootstrap, vanilla JavaScript,
Node.js, Express, and PostgreSQL.

## Initial setup

1. Install Node.js 20 or newer and PostgreSQL.
2. Create an empty PostgreSQL database named `ecommerce_store`.
3. Copy `.env.template` to `.env` and set `DATABASE_URL` and a unique
   `SESSION_SECRET`. Generate a secret with
   `node -e "console.log(require('node:crypto').randomBytes(48).toString('base64'))"`.
4. Install dependencies with `npm install`.
5. Apply the schema with `npm run db:migrate`.
6. Load the sample products with `npm run db:seed`.
7. Start the development server with `npm run dev`.
8. Open `http://localhost:3000` for the storefront or
   `http://localhost:3000/api/health` to verify the server is running.

The storefront reads products and categories from the PostgreSQL API. The
repeatable seed command imports the sample catalog in `public/data/products.json`.
Prices are shown in Kenyan shillings (KSh). Migration
`004_convert_prices_to_kes.sql` converts existing catalog and order values using
a one-time exchange-rate snapshot; new sample catalog prices are already in KSh.
The cart is saved in browser local storage. Authenticated checkout submits only
product IDs and quantities; the server loads current prices, validates stock,
and creates the order transactionally. This initial version records payment as
pending and does not collect payment.

## API

- `GET /api/products` returns the catalog, stock counts, and review summaries.
- `GET /api/products/:id` returns one product.
- `GET /api/products/:id/reviews` returns verified customer reviews.
- `POST /api/products/:id/reviews` lets an authenticated customer who ordered the
  product in a completed order submit one rating and review.
- `GET /api/categories` returns store categories, including categories with no
  products yet.
- `POST /api/contact` sends a validated contact message to the configured store email.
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
- `PATCH /api/account/orders/:reference/cancel` cancels the customer's own
  pending, unpaid order and restores its items to stock.
- `GET /api/admin/products`, `POST /api/admin/products`,
  `PUT /api/admin/products/:id`, and `DELETE /api/admin/products/:id` manage
  the catalog for administrators.
- `GET /api/admin/orders`, `GET /api/admin/orders/:reference`, and
  `PATCH /api/admin/orders/:reference/status` manage orders for administrators.

Order and account endpoints require an authenticated session. Mutating
authentication, account, and order requests require a CSRF token obtained from
`GET /api/auth/csrf-token`. Password-reset requests use generic responses to
avoid revealing whether an email belongs to an account. Reset tokens expire
after 30 minutes, are stored only as SHA-256 hashes, and are single-use.

Checkout redirects guests to sign in and preserves the local-storage cart.
Account, checkout, order-history, and order-detail pages redirect guests to
sign in before serving page content, preserving the requested destination.
After a successful order, the cart is cleared and the customer is shown the
owner-verified order details, fulfillment progress, and pending payment status.
Order history can be searched by reference and filtered by fulfillment status.

Password-reset and contact-form email delivery are disabled until SMTP is
configured in `.env`. Set `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, and
`SMTP_FROM`; set `CONTACT_EMAIL` to the store inbox, and set both
`SMTP_USER` and `SMTP_PASSWORD` when the server requires authentication.
`APP_BASE_URL` must be the public application URL and use HTTPS in production.
When SMTP is missing or invalid, email endpoints return a service-unavailable
response; password reset never returns a reset token.

Registration requires a 12-character password with at least three character
types. Passwords are bcrypt-hashed. Sessions are stored in PostgreSQL and use
HTTP-only, SameSite cookies; production cookies are secure-only. Remembered
sessions last up to 30 days, while standard sessions last up to 2 hours.

## Admin catalog

Run database migrations, register the account that should manage the store,
then grant it administrator access from the project directory:

```text
npm run db:migrate
npm run admin:grant -- admin@example.com
```

The command only updates an existing account; public registration never grants
admin access. Administrators can add products and edit product details, pricing,
stock, and order fulfillment status from `/admin.html`. Cancelling a pending
or processing order restores its stock in the same transaction; paid orders
cannot be cancelled through this interface. Product images must use HTTPS on
`images.unsplash.com`; products referenced by past orders cannot be deleted.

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
.env.template
package.json
```

## Implementation stages

1. Project scaffold and dependencies
2. Responsive storefront pages and persistent cart (complete)
3. PostgreSQL schema, migrations, and sample products
4. Product APIs and transactional order processing
5. Authentication, user accounts, and order history
6. Secure password-reset workflow (complete; SMTP must be configured)
7. Frontend/API integration (implemented; database-backed catalog, authenticated checkout, order ownership, and stock updates verified locally)
