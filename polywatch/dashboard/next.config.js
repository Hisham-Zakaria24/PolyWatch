/** @type {import('next').NextConfig} */
const GATEWAY = process.env.GATEWAY_URL || 'http://localhost:4000';

module.exports = {
  reactStrictMode: true,
  // Proxy /api/* to the Node.js gateway so the browser never sees CORS issues.
  async rewrites() {
    return [{ source: '/api/:path*', destination: `${GATEWAY}/api/:path*` }];
  },
};

