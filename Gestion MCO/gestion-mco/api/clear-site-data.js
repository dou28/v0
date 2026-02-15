/**
 * Route Vercel qui renvoie l'en-tête Clear-Site-Data (comme "Clear site data" des DevTools).
 * Le navigateur vide cache, cookies, storage, puis suit la redirection vers /.
 */
module.exports = (req, res) => {
  res.setHeader('Clear-Site-Data', '"cache", "cookies", "storage", "executionContexts"');
  res.redirect(302, '/');
  res.end();
};
