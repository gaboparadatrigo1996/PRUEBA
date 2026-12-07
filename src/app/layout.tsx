import type { Metadata } from 'next';
import localFont from 'next/font/local';
import type { ReactNode } from 'react';

import './globals.css';

const fuenteSans = localFont({
  src: './fuentes/plus-jakarta-sans-variable.woff2',
  variable: '--fuente-sans',
  display: 'swap',
  weight: '400 700',
});

const fuenteEditorial = localFont({
  src: './fuentes/fraunces-variable.woff2',
  variable: '--fuente-editorial',
  display: 'swap',
  weight: '500 700',
});

export const metadata: Metadata = {
  title: {
    default: 'InmoAndes | Portal Inmobiliario de Bolivia',
    template: '%s | InmoAndes',
  },
  description:
    'Plataforma de gestión, revisión y publicación de propiedades inmobiliarias en Bolivia con precios en dólares y bolivianos al tipo de cambio oficial del BCB.',
};

interface PropiedadesLayoutRaiz {
  children: ReactNode;
}

export default function LayoutRaiz({ children }: PropiedadesLayoutRaiz) {
  return (
    <html lang="es" className={`${fuenteSans.variable} ${fuenteEditorial.variable}`}>
      <body className="min-h-screen antialiased">{children}</body>
    </html>
  );
}
