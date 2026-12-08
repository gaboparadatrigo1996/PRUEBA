'use client';

import { Loader2, LogOut } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useState } from 'react';

import { combinarClases } from '@/librerias/clases';

interface PropiedadesBotonCerrarSesion {
  className?: string;
}

export function BotonCerrarSesion({ className }: PropiedadesBotonCerrarSesion) {
  const router = useRouter();
  const [cerrando, setCerrando] = useState(false);

  async function manejarCierreSesion(): Promise<void> {
    if (cerrando) {
      return;
    }
    setCerrando(true);

    try {
      await fetch('/api/autenticacion/salir', {
        method: 'POST',
      });
      router.push('/ingresar');
      router.refresh();
    } finally {
      setCerrando(false);
    }
  }

  return (
    <button
      type="button"
      onClick={manejarCierreSesion}
      disabled={cerrando}
      className={combinarClases(
        'inline-flex min-h-[2.5rem] items-center justify-center gap-2 rounded-xl border border-[#78716c] bg-white px-4 py-2 text-sm font-semibold text-[#1c1917] transition hover:border-[#163832] hover:bg-[#f1ede4] disabled:cursor-not-allowed disabled:opacity-65',
        className
      )}
    >
      {cerrando ? (
        <>
          <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
          <span className="sm:hidden">Saliendo...</span>
          <span className="hidden sm:inline">Cerrando sesión...</span>
        </>
      ) : (
        <>
          <LogOut className="h-4 w-4" aria-hidden="true" />
          <span className="sm:hidden">Salir</span>
          <span className="hidden sm:inline">Cerrar sesión</span>
        </>
      )}
    </button>
  );
}
