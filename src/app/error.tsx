'use client';

interface PropiedadesErrorGlobal {
  error: Error & { digest?: string };
  reset: () => void;
}

export default function ErrorGlobal({ reset }: PropiedadesErrorGlobal) {
  return (
    <main className="mx-auto flex min-h-screen max-w-xl flex-col items-center justify-center px-6 text-center">
      <p className="text-sm font-semibold tracking-widest uppercase text-red-700">
        Error inesperado
      </p>
      <h1 className="mt-3 text-3xl font-semibold text-stone-900">No pudimos cargar esta vista</h1>
      <p className="mt-3 text-stone-600">
        Ocurrió un inconveniente temporal al procesar la solicitud. Puedes reintentar en unos
        segundos.
      </p>
      <button
        type="button"
        onClick={reset}
        className="mt-6 inline-flex items-center rounded-lg bg-stone-900 px-5 py-2.5 text-sm font-medium text-white transition hover:bg-stone-800"
      >
        Intentar nuevamente
      </button>
    </main>
  );
}
