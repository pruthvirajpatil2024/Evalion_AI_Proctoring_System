// Replaces the old static "proxy" field in package.json. That field always
// pointed at http://localhost:5000/ - fine while the backend only spoke
// plain HTTP, but once scripts/generate-dev-cert.js provisions a cert and
// backend/server.js switches to HTTPS-only, a proxy target hardcoded to
// http:// gets ECONNREFUSED (nothing listens on HTTP anymore), and the dev
// server's proxy error text response is what broke JSON.parse() on the
// frontend ("Unexpected token 'P', "Proxy erro"..."). This file mirrors the
// same cert-existence check server.js uses, so the proxy target always
// matches whatever protocol the backend is actually listening on.
const { createProxyMiddleware } = require('http-proxy-middleware');
const fs = require('fs');
const path = require('path');

const certPath = path.join(__dirname, '..', '..', 'certs', 'dev-cert.pem');
const keyPath = path.join(__dirname, '..', '..', 'certs', 'dev-key.pem');
const hasCerts = fs.existsSync(certPath) && fs.existsSync(keyPath);
const target = hasCerts ? 'https://localhost:5000' : 'http://localhost:5000';

module.exports = function (app) {
  app.use(
    ['/api', '/run-python', '/run-java', '/run-javascript'],
    createProxyMiddleware({
      target,
      changeOrigin: true,
      // This proxy hop is server-to-server on localhost only (never touches
      // the browser or the LAN), so skipping cert validation for the dev
      // cert here carries none of the risk it would over a real network hop.
      secure: false,
    }),
  );
};
