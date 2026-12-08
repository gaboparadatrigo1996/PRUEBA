import Link from 'next/link';

import { LogoMarca } from '@/componentes/compartidos/logo-marca';

export function PiePagina() {
  return (
    <footer className="mt-20 border-t border-[#d6d3cd] bg-[#f1ede4]">
      <div className="mx-auto flex max-w-7xl flex-col gap-6 px-4 py-10 sm:px-6 md:flex-row md:items-center md:justify-between lg:px-8">
        <div className="flex flex-col items-start gap-2.5 sm:flex-row sm:items-center sm:gap-4">
          <LogoMarca className="h-10" />
          <p className="max-w-[48ch] text-xs leading-relaxed text-[#57534e]">
            Todas las propiedades visibles en este portal cuentan con revisión y aprobación previa
            con equivalencia oficial USD/BOB del Banco Central de Bolivia.
          </p>
        </div>

        <nav aria-label="Pie de página" className="flex flex-wrap items-center gap-5 text-sm">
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
