import Link from 'next/link';

export default function PaginaNoEncontrada() {
  return (
    <main className="mx-auto flex min-h-screen max-w-xl flex-col items-center justify-center px-6 text-center">
      <p className="text-sm font-semibold tracking-widest uppercase text-amber-800">Error 404</p>
      <h1 className="mt-3 text-3xl font-semibold text-stone-900">Página no encontrada</h1>
      <p className="mt-3 text-stone-600">
        El recurso o la propiedad que buscas no existe o ya no se encuentra disponible.
      </p>
      <Link
        href="/"
        className="mt-6 inline-flex items-center rounded-lg bg-stone-900 px-5 py-2.5 text-sm font-medium text-white transition hover:bg-stone-800"
      >
        Volver al inicio
      </Link>
    </main>
  );
}
