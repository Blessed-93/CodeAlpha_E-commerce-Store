function requirePageAuth(req, res, next) {
  const userId = String(req.session?.userId ?? '');
  if (/^[1-9]\d{0,18}$/.test(userId)) {
    next();
    return;
  }

  const returnTo = req.originalUrl || req.url;
  res.set('Cache-Control', 'no-store');
  res.redirect(`/login.html?returnTo=${encodeURIComponent(returnTo)}`);
}

module.exports = requirePageAuth;
