export default function PaginaInicio() {
  return (
    <main className="mx-auto flex min-h-screen max-w-4xl flex-col items-center justify-center px-6 py-16 text-center">
      <p className="text-sm font-medium tracking-widest uppercase text-amber-800">
        Portal Inmobiliario Bolivia
      </p>
      <h1 className="mt-4 text-4xl font-semibold tracking-tight text-stone-900">
        Andamiaje base inicializado
      </h1>
      <p className="mt-4 max-w-xl text-base leading-relaxed text-stone-600">
        La estructura modular con Next.js App Router, TypeScript estricto, Tailwind CSS y validación
        de entorno con Zod está operativa. El portal público y los paneles de gestión se
        incorporarán en las siguientes fases.
      </p>
    </main>
  );
}
