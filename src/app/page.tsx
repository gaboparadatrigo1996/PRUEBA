import Link from 'next/link';

export default function PaginaInicio() {
  return (
    <main className="mx-auto flex min-h-screen max-w-4xl flex-col items-center justify-center px-6 py-16 text-center">
      <p className="text-xs font-semibold tracking-widest text-[#9a4a1c] uppercase">
        InmoAndes · Portal Inmobiliario Bolivia
      </p>
      <h1 className="mt-4 font-serif text-4xl font-semibold tracking-tight text-[#1c1917]">
        Portal inmobiliario en construcción por fases
      </h1>
      <p className="mt-4 max-w-[54ch] text-base leading-relaxed text-[#57534e]">
        La base de datos PostgreSQL y el sistema de autenticación con JWT en cookie HttpOnly y roles
        están activos. El catálogo público de propiedades se habilitará en la Fase 6.
      </p>
      <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
        <Link
          href="/ingresar"
          className="inline-flex min-h-[2.75rem] items-center justify-center rounded-xl bg-[#163832] px-6 py-2.5 text-sm font-semibold text-white transition hover:bg-[#0f2924]"
        >
          Ingresar al panel
        </Link>
      </div>
    </main>
  );
}
