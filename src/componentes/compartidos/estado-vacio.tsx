import { SearchX } from 'lucide-react';
import type { ReactNode } from 'react';

interface PropiedadesEstadoVacio {
  titulo: string;
  descripcion: string;
  accion?: ReactNode;
  icono?: ReactNode;
}

export function EstadoVacio({ titulo, descripcion, accion, icono }: PropiedadesEstadoVacio) {
  return (
    <section
      role="status"
      className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-[#c7bfb0] bg-white px-6 py-14 text-center"
    >
      <div className="inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-[#f1ede4] text-[#163832]">
        {icono ?? <SearchX className="h-7 w-7" aria-hidden="true" />}
      </div>
      <h2 className="mt-4 font-serif text-2xl font-semibold text-[#1c1917]">{titulo}</h2>
      <p className="mt-2 max-w-[48ch] text-sm text-[#57534e]">{descripcion}</p>
      {accion ? <div className="mt-6">{accion}</div> : null}
    </section>
  );
}
