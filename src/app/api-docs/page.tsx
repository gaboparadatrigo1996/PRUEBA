import { ArrowLeft, Code2, ShieldCheck } from 'lucide-react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';

import { VisorSwagger } from '@/componentes/api-docs/visor-swagger';
import { LogoMarca } from '@/componentes/compartidos/logo-marca';
import { obtenerSesion } from '@/librerias/sesion';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Documentación API (Swagger)',
  description:
    'Especificación OpenAPI 3.0.3 interactiva restringida al rol Supervisor del Portal Inmobiliario InmoAndes Bolivia.',
  robots: {
    index: false,
    follow: false,
  },
};

export default async function PaginaDocumentacionApi() {
  const sesion = await obtenerSesion();
  if (!sesion) {
    redirect('/ingresar?siguiente=/api-docs');
  }
  if (sesion.rol !== 'SUPERVISOR') {
    redirect('/acceso-denegado');
  }

  return (
    <div className="min-h-screen bg-[#f8f6f1]">
      <header className="barra-flotante-gpu sticky top-0 z-30 border-b border-[#d6d3cd] bg-[#f8f6f1]/92 backdrop-blur-[8px]">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <Link href="/panel/supervisor" aria-label="InmoAndes — Volver al panel de supervisor">
              <LogoMarca prioritaria className="h-9 sm:h-10" />
            </Link>
            <span className="hidden h-7 w-px bg-[#d6d3cd] sm:block" aria-hidden="true" />
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#d6d3cd] bg-white px-3 py-1 text-xs font-semibold text-[#163832]">
              <ShieldCheck className="h-3.5 w-3.5 text-[#9a4a1c]" aria-hidden="true" />
              <span>Swagger · Solo Supervisor</span>
            </span>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            <a
              href="/api/openapi"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#d6d3cd] bg-white px-3 py-2 text-xs font-semibold text-[#44403c] transition-colors hover:border-[#163832] hover:text-[#163832]"
            >
              <Code2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>JSON OpenAPI</span>
            </a>
            <Link
              href="/panel/supervisor"
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#163832] px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#0f2924]"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Volver al panel</span>
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
        <div className="mb-5 rounded-2xl border border-[#d6d3cd] bg-white px-5 py-4 shadow-xs">
          <p className="text-xs leading-relaxed text-[#57534e]">
            <strong className="font-semibold text-[#163832]">
              Acceso técnico restringido ({sesion.nombreCompleto}):
            </strong>{' '}
            esta consola OpenAPI y el esquema{' '}
            <code className="rounded bg-[#f1ede4] px-1.5 py-0.5 text-[#1c1917]">/api/openapi</code>{' '}
            son visibles únicamente para cuentas con rol{' '}
            <strong className="font-semibold text-[#1c1917]">SUPERVISOR</strong>. Tu sesión activa
            en cookie{' '}
            <code className="rounded bg-[#f1ede4] px-1.5 py-0.5 text-[#1c1917]">HttpOnly</code> se
            adjunta automáticamente en cada prueba desde esta página.
          </p>
        </div>

        <section
          aria-label="Documentación interactiva Swagger UI"
          className="overflow-hidden rounded-2xl border border-[#d6d3cd] bg-white p-3 shadow-xs sm:p-5"
        >
          <VisorSwagger />
        </section>
      </main>
    </div>
  );
}
