import { Compass } from 'lucide-react';
import Link from 'next/link';

export default function PaginaNoEncontrada() {
  return (
    <main className="mx-auto flex min-h-screen max-w-xl flex-col items-center justify-center px-6 py-16 text-center">
      <div className="inline-flex h-14 w-14 items-center justify-center rounded-2xl border border-[#d6d3cd] bg-[#f1ede4] text-[#163832]">
        <Compass className="h-7 w-7" aria-hidden="true" />
      </div>
      <p className="mt-5 text-xs font-semibold tracking-widest text-[#9a4a1c] uppercase">
        Error 404 · Página no encontrada
      </p>
      <h1 className="mt-2 font-serif text-3xl font-semibold text-[#1c1917]">
        No encontramos esta página
      </h1>
      <p className="mt-3 max-w-[46ch] text-base text-[#57534e]">
        El recurso o la propiedad que buscas no existe o ya no se encuentra disponible.
      </p>
      <Link
        href="/propiedades"
        className="mt-8 inline-flex min-h-[2.75rem] items-center justify-center rounded-xl bg-[#163832] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#0f2924]"
      >
        Volver al catálogo público
      </Link>
    </main>
  );
}
