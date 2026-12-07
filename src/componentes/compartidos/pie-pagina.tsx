import { Building2 } from 'lucide-react';
import Link from 'next/link';

export function PiePagina() {
  return (
    <footer className="mt-20 border-t border-[#d6d3cd] bg-[#f1ede4]">
      <div className="mx-auto flex max-w-7xl flex-col gap-6 px-4 py-10 sm:px-6 md:flex-row md:items-center md:justify-between lg:px-8">
        <div className="flex items-start gap-3">
          <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#163832] text-white">
            <Building2 className="h-4 w-4" aria-hidden="true" />
          </span>
          <div>
            <p className="font-serif text-base font-semibold text-[#1c1917]">InmoAndes Bolivia</p>
            <p className="mt-0.5 max-w-[48ch] text-xs text-[#57534e]">
              Todas las propiedades visibles en este portal cuentan con revisión y aprobación previa
              con equivalencia oficial USD/BOB del Banco Central de Bolivia.
            </p>
          </div>
        </div>

        <nav
          aria-label="Enlaces de pie de página"
          className="flex flex-wrap items-center gap-5 text-sm"
        >
          <Link
            href="/propiedades"
            className="font-medium text-[#44403c] underline-offset-4 transition hover:text-[#163832] hover:underline"
          >
            Explorar propiedades
          </Link>
          <Link
            href="/ingresar"
            className="font-medium text-[#44403c] underline-offset-4 transition hover:text-[#163832] hover:underline"
          >
            Acceso para personal
          </Link>
        </nav>
      </div>
    </footer>
  );
}
