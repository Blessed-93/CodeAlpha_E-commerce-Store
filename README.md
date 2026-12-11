# E-Commerce Store

A step-by-step full-stack store using HTML, CSS, Bootstrap, vanilla JavaScript,
Node.js, Express, and PostgreSQL.

## Initial setup

1. Install Node.js 20 or newer and PostgreSQL.
2. Create an empty PostgreSQL database named `ecommerce_store`.
3. Copy `.env.example` to `.env` and set `DATABASE_URL` and a unique
   `SESSION_SECRET`.
4. Install dependencies with `npm install`.
5. Start the development server with `npm run dev`.
6. Open `http://localhost:3000` for the storefront or
   `http://localhost:3000/api/health` to verify the server is running.

The storefront currently uses the sample catalog in `public/data/products.json`.
Its cart is saved in the browser's local storage. Checkout is intentionally
disabled until the order API is implemented. After creating the PostgreSQL
database and configuring `DATABASE_URL` in `.env`, initialize it with:

```sh
npm run db:migrate
npm run db:seed
```

The seed command reads the storefront sample catalog and only inserts products
whose IDs are not already present. The storefront will be connected to the
database-backed product API in a later stage.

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
scripts/                  # Migration and sample-data commands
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
