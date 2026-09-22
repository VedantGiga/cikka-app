const { getDefaultConfig } = require('expo/metro-config');
const http = require('http');

const config = getDefaultConfig(__dirname);

const originalEnhanceMiddleware = config.server.enhanceMiddleware;

// Metro Reverse Proxy: Proxies all /api requests directly to cikka-backend on port 4000.
// This allows the mobile app to hit the real backend over LAN, Wi-Fi, or Expo Cloud Tunnel.
config.server.enhanceMiddleware = (metroMiddleware, server) => {
  const enhanced = originalEnhanceMiddleware
    ? originalEnhanceMiddleware(metroMiddleware, server)
    : metroMiddleware;

  return (req, res, next) => {
    if (req.url && req.url.startsWith('/api')) {
      console.log(`[Metro Proxy] Forwarding ${req.method} ${req.url} -> http://localhost:4000${req.url}`);

      const proxyReq = http.request(
        {
          hostname: 'localhost',
          port: 4000,
          path: req.url,
          method: req.method,
          headers: {
            ...req.headers,
            host: 'localhost:4000',
          },
        },
        (proxyRes) => {
          console.log(`[Metro Proxy] Response ${proxyRes.statusCode} from backend for ${req.url}`);
          res.writeHead(proxyRes.statusCode, proxyRes.headers);
          proxyRes.pipe(res, { end: true });
        }
      );

      proxyReq.on('error', (err) => {
        console.error(`[Metro Proxy Error] Could not connect to backend at localhost:4000:`, err.message);
        res.writeHead(502, { 'Content-Type': 'application/json' });
        res.end(
          JSON.stringify({
            error: 'Backend API on port 4000 is not reachable. Make sure cikka-backend is running.',
          })
        );
      });

      req.pipe(proxyReq, { end: true });
      return;
    }

    return enhanced(req, res, next);
  };
};

module.exports = config;
