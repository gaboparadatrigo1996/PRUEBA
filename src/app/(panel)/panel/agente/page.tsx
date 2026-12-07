import { Building2, ShieldCheck } from 'lucide-react';
import type { Metadata } from 'next';
import { redirect } from 'next/navigation';

import { BotonCerrarSesion } from '@/componentes/autenticacion/boton-cerrar-sesion';
import { obtenerSesion } from '@/librerias/sesion';

export const metadata: Metadata = {
  title: 'Panel del Agente',
  description: 'Área privada de gestión de propiedades para agentes inmobiliarios.',
};

export default async function PaginaPanelAgente() {
  const sesion = await obtenerSesion();
  if (!sesion) {
    redirect('/ingresar?siguiente=/panel/agente');
  }
  if (sesion.rol !== 'AGENTE') {
    redirect('/acceso-denegado');
  }

  return (
    <main className="mx-auto max-w-5xl px-6 py-12">
      <header className="flex flex-wrap items-center justify-between gap-4 border-b border-[#d6d3cd] pb-6">
        <div className="flex items-center gap-3">
          <span className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-[#163832] text-white">
            <Building2 className="h-5 w-5" aria-hidden="true" />
          </span>
          <div>
            <p className="text-xs font-semibold tracking-wider text-[#9a4a1c] uppercase">
              Panel de Agente
            </p>
            <h1 className="font-serif text-2xl font-semibold text-[#1c1917]">
              Bienvenido, {sesion.nombreCompleto}
            </h1>
          </div>
        </div>
        <BotonCerrarSesion />
      </header>

      <section className="mt-8 rounded-2xl border border-[#d6d3cd] bg-white p-6 shadow-sm">
        <div className="flex items-start gap-3">
          <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-[#163832]" aria-hidden="true" />
          <div>
            <h2 className="text-base font-semibold text-[#1c1917]">
              Sesión verificada en servidor
            </h2>
            <p className="mt-1 text-sm text-[#57534e]">
              Correo: <strong className="text-[#1c1917]">{sesion.correo}</strong> · Rol:{' '}
              <strong className="text-[#163832]">AGENTE</strong>. En las siguientes fases se
              habilitará aquí el CRUD completo de tus propiedades y el seguimiento de observaciones.
            </p>
          </div>
        </div>
      </section>
    </main>
  );
}
