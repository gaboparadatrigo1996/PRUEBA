'use client';

import { AvisoError } from '@/componentes/compartidos/aviso-error';

interface PropiedadesErrorCatalogo {
  error: Error & { digest?: string };
  reset: () => void;
}

export default function ErrorCatalogoPropiedades({ reset }: PropiedadesErrorCatalogo) {
  return (
    <main className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
      <AvisoError
        titulo="Error al cargar el catálogo público"
        mensaje="Ocurrió un inconveniente temporal al consultar las propiedades disponibles. Intenta recargar la vista."
        onReintentar={reset}
      />
    </main>
  );
}
