import type { Metadata } from 'next';
import { Fraunces, Plus_Jakarta_Sans } from 'next/font/google';
import type { ReactNode } from 'react';

import './globals.css';

const fuenteSans = Plus_Jakarta_Sans({
  subsets: ['latin'],
  variable: '--fuente-sans',
  display: 'swap',
  weight: ['400', '500', '600', '700'],
});

const fuenteEditorial = Fraunces({
  subsets: ['latin'],
  variable: '--fuente-editorial',
  display: 'swap',
  weight: ['500', '600', '700'],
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
