/** @type {import('next').NextConfig} */
const nextConfig = {
    // Playwright (and the default webServer URL) reach the dev server via 127.0.0.1.
    // Next 16 blocks /_next/* dev resources from non-localhost origins unless allowed,
    // which stops client hydration and leaves the login form inert.
    allowedDevOrigins: ['127.0.0.1'],
}

module.exports = nextConfig
