import { AlertTriangle, RefreshCw } from 'lucide-react';

interface PropiedadesAvisoError {
  titulo?: string;
  mensaje: string;
  onReintentar?: () => void;
}

export function AvisoError({
  titulo = 'No pudimos cargar la información',
  mensaje,
  onReintentar,
}: PropiedadesAvisoError) {
  return (
    <section
      role="alert"
      className="mx-auto flex max-w-xl flex-col items-center rounded-2xl border border-[#b91c1c]/40 bg-[#fef2f2] px-6 py-10 text-center"
    >
      <span className="inline-flex h-12 w-12 items-center justify-center rounded-xl bg-white text-[#b91c1c] shadow-xs">
        <AlertTriangle className="h-6 w-6" aria-hidden="true" />
      </span>
      <h2 className="mt-4 font-serif text-xl font-semibold text-[#7f1d1d]">{titulo}</h2>
      <p className="mt-2 text-sm text-[#991b1b]">{mensaje}</p>
      {onReintentar ? (
        <button
          type="button"
          onClick={onReintentar}
          className="mt-6 inline-flex min-h-[2.5rem] items-center gap-2 rounded-xl bg-[#163832] px-5 py-2 text-sm font-semibold text-white transition hover:bg-[#0f2924]"
        >
          <RefreshCw className="h-4 w-4" aria-hidden="true" />
          <span>Reintentar</span>
        </button>
      ) : null}
    </section>
  );
}
