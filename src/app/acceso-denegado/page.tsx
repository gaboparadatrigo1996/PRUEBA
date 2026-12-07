import { ShieldAlert } from 'lucide-react';
import type { Metadata } from 'next';
import Link from 'next/link';

import { obtenerRutaPanelPorRol, obtenerSesion } from '@/librerias/sesion';

export const metadata: Metadata = {
  title: 'Acceso denegado',
  description: 'No cuentas con los permisos necesarios para acceder a esta sección.',
};

export default async function PaginaAccesoDenegado() {
  const sesion = await obtenerSesion();
  const rutaPanelPropio = sesion ? obtenerRutaPanelPorRol(sesion.rol) : '/ingresar';

  return (
    <main className="mx-auto flex min-h-screen max-w-xl flex-col items-center justify-center px-6 py-16 text-center">
      <div className="inline-flex h-14 w-14 items-center justify-center rounded-2xl border border-[#b91c1c]/30 bg-[#fef2f2] text-[#b91c1c]">
        <ShieldAlert className="h-7 w-7" aria-hidden="true" />
      </div>

      <p className="mt-5 text-xs font-semibold tracking-widest text-[#9a4a1c] uppercase">
        Error 403 · Acceso restringido
      </p>
      <h1 className="mt-2 font-serif text-3xl font-semibold text-[#1c1917]">
        No tienes permiso para acceder a esta sección
      </h1>
      <p className="mt-3 max-w-[46ch] text-base text-[#57534e]">
        {sesion
          ? `Tu cuenta (${sesion.correo}) tiene el rol de ${sesion.rol === 'AGENTE' ? 'Agente' : 'Supervisor'} y no puede ingresar al panel de otro rol.`
          : 'Debes iniciar sesión con una cuenta autorizada para ingresar a este panel.'}
      </p>

      <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
        <Link
          href={rutaPanelPropio}
          className="inline-flex min-h-[2.75rem] items-center justify-center rounded-xl bg-[#163832] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#0f2924]"
        >
          {sesion ? 'Ir a mi panel' : 'Iniciar sesión'}
        </Link>
        <Link
          href="/"
          className="inline-flex min-h-[2.75rem] items-center justify-center rounded-xl border border-[#78716c] bg-white px-5 py-2.5 text-sm font-semibold text-[#1c1917] transition hover:bg-[#f1ede4]"
        >
          Ir al portal público
        </Link>
      </div>
    </main>
  );
}
