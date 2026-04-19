/** @type {import('next').NextConfig} */
const nextConfig = {
  images: {
    domains: ['lh3.googleusercontent.com', 'platform-lookaside.fbsbx.com'],
  },
  experimental: {
    esmExternals: false,
  },
  swcMinify: false,
}

module.exports = nextConfig