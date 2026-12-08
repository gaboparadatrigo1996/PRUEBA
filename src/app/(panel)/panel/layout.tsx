import { redirect } from 'next/navigation';
import { Suspense, type ReactNode } from 'react';

import { BarraNavegacionPanel } from '@/componentes/panel/barra-navegacion-panel';
import { obtenerSesion } from '@/librerias/sesion';

interface PropiedadesLayoutPanel {
  children: ReactNode;
}

export default async function LayoutPanel({ children }: PropiedadesLayoutPanel) {
  const sesion = await obtenerSesion();
  if (!sesion) {
    redirect('/ingresar');
  }

  return (
    <div className="seccion-catalogo-anclaje flex min-h-screen flex-col bg-[#f8f6f1]">
      <a
        href="#contenido-principal"
        className="oculto-visualmente fixed top-3 left-3 z-50 rounded-xl bg-[#163832] px-4 py-2.5 text-sm font-semibold text-white shadow-lg"
      >
        Ir al contenido principal
      </a>
      <Suspense fallback={<div className="h-28 border-b border-[#d6d3cd] bg-white" />}>
        <BarraNavegacionPanel sesion={sesion} />
      </Suspense>
      <div className="mx-auto w-full max-w-7xl flex-1 px-4 pt-6 pb-10 sm:px-6 lg:px-8">
        {children}
      </div>
    </div>
  );
}
