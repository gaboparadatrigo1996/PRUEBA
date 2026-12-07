import { ArrowLeft, Building2 } from 'lucide-react';
import Link from 'next/link';

export default function PropiedadNoEncontrada() {
  return (
    <main className="mx-auto flex max-w-xl flex-col items-center justify-center px-6 py-20 text-center">
      <span className="inline-flex h-14 w-14 items-center justify-center rounded-2xl border border-[#d6d3cd] bg-white text-[#163832] shadow-xs">
        <Building2 className="h-7 w-7" aria-hidden="true" />
      </span>
      <p className="mt-5 text-xs font-semibold tracking-widest text-[#9a4a1c] uppercase">
        Error 404 · Propiedad no disponible
      </p>
      <h1 className="mt-2 font-serif text-3xl font-semibold text-[#1c1917]">
        Esta propiedad no se encuentra publicada
      </h1>
      <p className="mt-3 max-w-[46ch] text-sm leading-relaxed text-[#57534e]">
        Es posible que el enlace sea incorrecto, que la propiedad haya sido retirada o que aún se
        encuentre en proceso de revisión interna.
      </p>
      <Link
        href="/propiedades"
        className="mt-8 inline-flex min-h-[2.75rem] items-center gap-2 rounded-xl bg-[#163832] px-6 py-2.5 text-sm font-semibold text-white transition hover:bg-[#0f2924]"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        <span>Explorar propiedades disponibles</span>
      </Link>
    </main>
  );
}
