/** @type {import('next').NextConfig} */
const nextConfig = {
  typescript: {
    ignoreBuildErrors: true,
  },
  images: {
    unoptimized: true,
  },
  // Проксі на бекенд: браузер б'є в той самий origin (localhost:3000) — без CORS у деві
  async rewrites() {
    return [
      {
        source: '/dotnet-api/:path*',
        destination: 'http://localhost:5082/:path*',
      },
    ];
  },
}

export default nextConfig
