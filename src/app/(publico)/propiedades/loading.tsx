import { EsqueletoBloque } from '@/componentes/ui/esqueleto';

export default function CargandoPropiedades() {
  return (
    <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 lg:py-12">
      <p role="status" className="oculto-visualmente">
        Cargando catálogo de propiedades aprobadas...
      </p>

      <div aria-busy="true" aria-hidden="true" className="space-y-8">
        <div className="rounded-3xl border border-[#d6d3cd] bg-[#ebe6dc] p-8 sm:p-10">
          <EsqueletoBloque className="h-5 w-44" />
          <EsqueletoBloque className="mt-4 h-10 w-3/4 max-w-xl" />
          <EsqueletoBloque className="mt-3 h-4 w-2/3 max-w-lg" />
        </div>

        <div className="rounded-2xl border border-[#d6d3cd] bg-white p-5">
          <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
            <EsqueletoBloque className="h-11 md:col-span-6" />
            <EsqueletoBloque className="h-11 md:col-span-4" />
            <EsqueletoBloque className="h-11 md:col-span-2" />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, indice) => (
            <div
              key={indice}
              className="overflow-hidden rounded-2xl border border-[#d6d3cd] bg-white"
            >
              <EsqueletoBloque className="aspect-[16/10] w-full rounded-none" />
              <div className="space-y-3 p-5">
                <EsqueletoBloque className="h-3.5 w-1/2" />
                <EsqueletoBloque className="h-6 w-5/6" />
                <EsqueletoBloque className="h-16 w-full rounded-xl" />
                <EsqueletoBloque className="h-4 w-2/3" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </main>
  );
}
