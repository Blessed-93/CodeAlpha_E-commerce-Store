const path = require('node:path');
const express = require('express');
const helmet = require('helmet');
const categoryRoutes = require('./routes/category-routes');
const orderRoutes = require('./routes/order-routes');
const productRoutes = require('./routes/product-routes');
const { apiNotFound, errorHandler } = require('./middleware/error-handler');

const app = express();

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
app.use(express.static(path.join(__dirname, '..', 'public')));

app.use('/api/products', productRoutes);
app.use('/api/categories', categoryRoutes);
app.use('/api/orders', orderRoutes);

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok' });
});

app.use('/api', apiNotFound);
app.use(errorHandler);

module.exports = app;
