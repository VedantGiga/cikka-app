const { getDefaultConfig } = require('expo/metro-config');
const http = require('http');
const https = require('https');
const path = require('path');

const config = getDefaultConfig(__dirname);

const escapeRegExp = (str) => str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const existingBlockList = Array.isArray(config.resolver?.blockList)
  ? config.resolver.blockList
  : config.resolver?.blockList
    ? [config.resolver.blockList]
    : [];
const blockListFlags = existingBlockList[0]?.flags ?? '';
const rootPattern = path
  .resolve(__dirname)
  .split(/([/\\]+)/)
  .map((part, index) => {
    if (/^[/\\]+$/.test(part)) return '[/\\\\]+';
    if (index === 0 && process.platform === 'win32' && /^[a-zA-Z]:$/.test(part)) {
      const drive = part[0];
      return `[${drive.toLowerCase()}${drive.toUpperCase()}]:`;
    }
    return escapeRegExp(part);
  })
  .join('');

// Keep non-app workspace directories (backend, web frontend, build outputs) out of Metro's file watcher and resolver.
config.resolver = config.resolver || {};
config.resolver.blockList = [
  ...existingBlockList,
  ...['cikka-backend', 'cikka-fe', 'dist', '.expo-test-bundle'].map(
    (dir) => new RegExp(`^${rootPattern}[/\\\\]${escapeRegExp(dir)}(?:[/\\\\]|$)`, blockListFlags)
  ),
];

const originalEnhanceMiddleware = config.server.enhanceMiddleware;

// Metro Reverse Proxy: Proxies all /api requests to api.cikka.club (or local backend if USE_LOCAL_BACKEND=true)
config.server.enhanceMiddleware = (metroMiddleware, server) => {
  const enhanced = originalEnhanceMiddleware
    ? originalEnhanceMiddleware(metroMiddleware, server)
    : metroMiddleware;

  return (req, res, next) => {
    if (req.url && req.url.startsWith('/api')) {
      const useLocal = process.env.USE_LOCAL_BACKEND === 'true';
      const targetHost = useLocal ? '127.0.0.1' : 'api.cikka.club';
      const targetPort = useLocal ? 4000 : 443;
      const client = useLocal ? http : https;

      console.log(`[Metro Proxy] Forwarding ${req.method} ${req.url} -> ${useLocal ? 'http' : 'https'}://${targetHost}:${targetPort}${req.url}`);

      const cleanedHeaders = { ...req.headers, host: targetHost };
      delete cleanedHeaders['content-length'];

      const proxyReq = client.request(
        {
          hostname: targetHost,
          port: targetPort,
          path: req.url,
          method: req.method,
          headers: cleanedHeaders,
        },
        (proxyRes) => {
          console.log(`[Metro Proxy] Response ${proxyRes.statusCode} from ${targetHost} for ${req.url}`);
          res.writeHead(proxyRes.statusCode, proxyRes.headers);
          proxyRes.pipe(res, { end: true });
        }
      );

      proxyReq.on('error', (err) => {
        console.error(`[Metro Proxy Error] Could not connect to backend at ${targetHost}:`, err.message);
        res.writeHead(502, { 'Content-Type': 'application/json' });
        res.end(
          JSON.stringify({
            error: `Backend API at ${targetHost} is not reachable.`,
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
