# E-Commerce Store

A step-by-step full-stack store using HTML, CSS, Bootstrap, vanilla JavaScript,
Node.js, Express, and PostgreSQL.

## Initial setup

1. Install Node.js 20 or newer and PostgreSQL.
2. Copy `.env.example` to `.env` and set `DATABASE_URL` and a unique
   `SESSION_SECRET`.
3. Install dependencies with `npm install`.
4. Start the development server with `npm run dev`.
5. Open `http://localhost:3000` for the storefront or
   `http://localhost:3000/api/health` to verify the server is running.

The storefront currently uses the sample catalog in `public/data/products.json`.
Its cart is saved in the browser's local storage. Checkout is intentionally
disabled until the order API is implemented. Product data will be connected to
PostgreSQL in a later stage.

## Planned project structure

```text
public/
  pages/                  # Store, authentication, account, and order pages
  css/
  js/
src/
  app.js
  server.js
  config/                 # PostgreSQL and session configuration
  controllers/
  middleware/
  routes/
  services/
  validators/
database/
  migrations/
  seeds/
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
6. Secure password-reset workflow
7. Frontend/API integration and end-to-end testing
