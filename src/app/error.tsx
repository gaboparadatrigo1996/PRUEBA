'use client';

import { AlertTriangle } from 'lucide-react';
import Link from 'next/link';

interface PropiedadesErrorGlobal {
  error: Error & { digest?: string };
  reset: () => void;
}

export default function ErrorGlobal({ reset }: PropiedadesErrorGlobal) {
  return (
    <main className="mx-auto flex min-h-screen max-w-xl flex-col items-center justify-center px-6 py-16 text-center">
      <div className="inline-flex h-14 w-14 items-center justify-center rounded-2xl border border-[#b91c1c]/30 bg-[#fef2f2] text-[#b91c1c]">
        <AlertTriangle className="h-7 w-7" aria-hidden="true" />
      </div>
      <p className="mt-5 text-xs font-semibold tracking-widest text-[#b91c1c] uppercase">
        Error inesperado
      </p>
      <h1 className="mt-2 font-serif text-3xl font-semibold text-[#1c1917]">
        No pudimos cargar esta vista
      </h1>
      <p className="mt-3 max-w-[46ch] text-base text-[#57534e]">
        Ocurrió un inconveniente temporal al procesar la solicitud. Puedes reintentar en unos
        segundos o regresar al catálogo público.
      </p>
      <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
        <button
          type="button"
          onClick={reset}
          className="inline-flex min-h-[2.75rem] items-center justify-center rounded-xl bg-[#163832] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#0f2924]"
        >
          Intentar nuevamente
        </button>
        <Link
          href="/propiedades"
          className="inline-flex min-h-[2.75rem] items-center justify-center rounded-xl border border-[#78716c] bg-white px-5 py-2.5 text-sm font-semibold text-[#1c1917] transition hover:bg-[#f1ede4]"
        >
          Ir al catálogo público
        </Link>
      </div>
    </main>
  );
}
