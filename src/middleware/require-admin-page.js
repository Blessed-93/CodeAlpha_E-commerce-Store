const path = require('node:path');
const { getUserRole } = require('../services/authorization-service');

async function requireAdminPage(req, res, next) {
  res.set('Cache-Control', 'no-store');
  const userId = String(req.session?.userId ?? '');
  if (!/^[1-9]\d{0,18}$/.test(userId)) {
    res.redirect(`/login.html?returnTo=${encodeURIComponent(req.originalUrl)}`);
    return;
  }

  const role = await getUserRole(userId);
  if (!role) {
    res.redirect(`/login.html?returnTo=${encodeURIComponent(req.originalUrl)}`);
    return;
  }
  if (role !== 'admin') {
    res.status(403).sendFile(
      path.join(__dirname, '..', '..', 'public', 'access-denied.html'),
      {
        cacheControl: false,
        headers: {
          'Cache-Control': 'no-store',
          'Content-Security-Policy': "default-src 'self'; style-src 'self'; base-uri 'self'; frame-ancestors 'none'"
        }
      },
      next
    );
    return;
  }

  next();
}

module.exports = requireAdminPage;
