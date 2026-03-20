/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // All API routes are now Next.js API routes — no backend proxy needed
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: '**.supabase.co',
        pathname: '/storage/v1/object/public/**',
      },
    ],
  },
  // Allow large file uploads in API routes
  api: {
    bodyParser: {
      sizeLimit: '50mb',
    },
    responseLimit: '50mb',
  },
};

module.exports = nextConfig;
