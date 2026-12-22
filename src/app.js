const path = require('node:path');
const express = require('express');
const helmet = require('helmet');
const { csrfSync } = require('csrf-sync');
const adminOrderRoutes = require('./routes/admin-order-routes');
const adminProductRoutes = require('./routes/admin-product-routes');
const accountRoutes = require('./routes/account-routes');
const authRoutes = require('./routes/auth-routes');
const categoryRoutes = require('./routes/category-routes');
const contactRoutes = require('./routes/contact-routes');
const orderRoutes = require('./routes/order-routes');
const productRoutes = require('./routes/product-routes');
const sessionMiddleware = require('./config/session');
const requireAdminPage = require('./middleware/require-admin-page');
const requirePageAuth = require('./middleware/require-page-auth');
const { apiNotFound, errorHandler } = require('./middleware/error-handler');

const app = express();
const { csrfSynchronisedProtection, generateToken } = csrfSync();
const csrfProtection = csrfSynchronisedProtection;
const isProduction = process.env.NODE_ENV === 'production';
const protectedPages = new Set([
  '/account.html',
  '/checkout.html',
  '/orders.html',
  '/order.html'
]);

function preventCaching(req, res, next) {
  res.set('Cache-Control', 'no-store');
  next();
}

app.set('trust proxy', isProduction ? 1 : false);
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      imgSrc: ["'self'", 'data:', 'https://images.unsplash.com']
    }
  }
}));
app.use(express.json({ limit: '10kb' }));
app.use(express.urlencoded({ extended: false, limit: '10kb' }));
app.use('/vendor/bootstrap', express.static(path.join(__dirname, '..', 'node_modules', 'bootstrap', 'dist')));
app.use('/vendor/bootstrap-icons', express.static(path.join(__dirname, '..', 'node_modules', 'bootstrap-icons')));
app.get(
  '/admin.html',
  preventCaching,
  sessionMiddleware,
  requireAdminPage,
  (req, res, next) => {
    res.sendFile(
      path.join(__dirname, '..', 'public', 'admin.html'),
      { cacheControl: false, headers: { 'Cache-Control': 'no-store' } },
      next
    );
  }
);
for (const page of [
  '/account.html',
  '/checkout.html',
  '/orders.html',
  '/order.html',
  '/reset-password.html'
]) {
  const headers = { 'Cache-Control': 'no-store' };
  if (page === '/reset-password.html') {
    headers['Referrer-Policy'] = 'no-referrer';
  }
  const middleware = protectedPages.has(page)
    ? [sessionMiddleware, requirePageAuth]
    : [];
  app.get(page, ...middleware, (req, res, next) => {
    res.sendFile(
      path.join(__dirname, '..', 'public', page.slice(1)),
      { cacheControl: false, headers },
      next
    );
  });
}
app.use(express.static(path.join(__dirname, '..', 'public')));

app.use('/api/products', preventCaching, sessionMiddleware, csrfProtection, productRoutes);
app.use('/api/categories', categoryRoutes);
app.use('/api/contact', preventCaching, sessionMiddleware, csrfProtection, contactRoutes);
app.use('/api/admin', preventCaching, sessionMiddleware, csrfProtection, adminProductRoutes);
app.use('/api/admin', preventCaching, sessionMiddleware, csrfProtection, adminOrderRoutes);

app.use('/api/auth', preventCaching, sessionMiddleware);
app.get('/api/auth/csrf-token', (req, res) => {
  res.set('Cache-Control', 'no-store').json({ csrfToken: generateToken(req) });
});
app.use('/api/auth', csrfProtection, authRoutes);
app.use('/api/account', preventCaching, sessionMiddleware, csrfProtection, accountRoutes);
app.use('/api/orders', preventCaching, sessionMiddleware, csrfProtection, orderRoutes);

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok' });
});

app.use('/api', apiNotFound);
app.use(errorHandler);

module.exports = app;
