// next.config.js
/** @type {import('next').NextConfig} */
const nextConfig = {
  serverExternalPackages: ["@react-pdf/renderer"],
  images: {
    remotePatterns: [
      {
        protocol: 'http',
        hostname: '127.0.0.1',
        port: '8000',
      },
      {
        protocol: 'http', 
        hostname: 'localhost',
        port: '8000',
      },
      // Add your production domain when you deploy
      {
        protocol: 'https',
        hostname: 'www.htmmm.com',
      },
    ],
  },
};

module.exports = nextConfig;