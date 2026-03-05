/** @type {import('next').NextConfig} */
const nextConfig = {
  // Turbopack config (Next.js 16 default bundler)
  turbopack: {
    resolveAlias: {
      // Prevent react-pdf from trying to load the node 'canvas' module in the browser
      canvas: './empty-module.js',
    },
  },

  async rewrites() {
    return [
      // Proxy all /api/* calls to the Express backend
      {
        source: '/api/:path*',
        destination: 'http://localhost:3001/:path*',
      },
    ];
  },
};

module.exports = nextConfig;
