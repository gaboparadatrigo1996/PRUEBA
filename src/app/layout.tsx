import type { Metadata } from 'next';
import type { ReactNode } from 'react';

import './globals.css';

export const metadata: Metadata = {
  title: {
    default: 'Portal Inmobiliario | Propiedades en Bolivia',
    template: '%s | Portal Inmobiliario',
  },
  description:
    'Plataforma de gestión, revisión y publicación de propiedades inmobiliarias en Bolivia con precios en dólares y bolivianos al tipo de cambio oficial.',
};

interface PropiedadesLayoutRaiz {
  children: ReactNode;
}

export default function LayoutRaiz({ children }: PropiedadesLayoutRaiz) {
  return (
    <html lang="es">
      <body className="min-h-screen antialiased">{children}</body>
    </html>
  );
}
