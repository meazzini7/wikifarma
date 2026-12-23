/** @type {import('next').NextConfig} */
const nextConfig = {
  poweredByHeader: false,
  // Il sito non usa next/image: l'ottimizzatore resta spento (le foto arrivano gia'
  // ridimensionate da Unsplash) e non c'e' un endpoint in piu' da proteggere.
  images: { unoptimized: true },
  async headers() {
    return [
      {
        source: '/:path*',
        headers: [
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
        ],
      },
    ];
  },
};

export default nextConfig;
