import type { NextConfig } from 'next';

const esProduccion = process.env.NODE_ENV === 'production';

const directivaScript = esProduccion
  ? "script-src 'self' 'unsafe-inline'"
  : "script-src 'self' 'unsafe-inline' 'unsafe-eval'";

const politicaSeguridadContenido = [
  "default-src 'self'",
  directivaScript,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' https: data: blob:",
  "font-src 'self' data:",
  "connect-src 'self'",
  "frame-ancestors 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "object-src 'none'",
].join('; ');

const cabecerasSeguridad = [
  { key: 'Content-Security-Policy', value: politicaSeguridadContenido },
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  { key: 'X-Frame-Options', value: 'DENY' },
  { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
  ...(esProduccion
    ? [{ key: 'Strict-Transport-Security', value: 'max-age=63072000; includeSubDomains' }]
    : []),
];

const configuracionNext: NextConfig = {
  poweredByHeader: false,
  images: {
    // Se aceptan URLs HTTPS externas ingresadas por agentes y archivos locales vía /api/archivos/[nombre]
    remotePatterns: [
      {
        protocol: 'https',
        hostname: '**',
      },
    ],
  },
  async headers() {
    return [
      {
        source: '/:path*',
        headers: cabecerasSeguridad,
      },
    ];
  },
};

export default configuracionNext;
