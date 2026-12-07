import { ArrowLeft, Building2, CheckCircle2, ShieldCheck } from 'lucide-react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';

import { FormularioIngreso } from '@/componentes/autenticacion/formulario-ingreso';
import { obtenerRutaPanelPorRol, obtenerSesion } from '@/librerias/sesion';

export const metadata: Metadata = {
  title: 'Iniciar sesión',
  description: 'Acceso exclusivo para agentes y supervisores del portal inmobiliario InmoAndes.',
};

interface PropiedadesPaginaIngresar {
  searchParams: Promise<{ siguiente?: string | string[] }>;
}

export default async function PaginaIngresar({ searchParams }: PropiedadesPaginaIngresar) {
  const sesionActual = await obtenerSesion();
  if (sesionActual) {
    redirect(obtenerRutaPanelPorRol(sesionActual.rol));
  }

  const parametros = await searchParams;
  const rutaSiguiente = typeof parametros.siguiente === 'string' ? parametros.siguiente : undefined;

  return (
    <main className="min-h-screen bg-[#f8f6f1] lg:grid lg:grid-cols-12">
      {/* Columna principal del formulario */}
      <section className="flex min-h-screen flex-col justify-center px-5 py-10 sm:px-8 lg:order-2 lg:col-span-6 lg:min-h-0 lg:px-14 xl:px-20">
        <div className="transicion-entrada mx-auto w-full max-w-md">
          {/* Marca compacta visible solo en móvil/tableta al ocultarse el panel editorial lateral */}
          <div className="mb-6 flex items-center gap-2.5 lg:hidden">
            <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[#163832] text-white shadow-xs">
              <Building2 className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <p className="font-serif text-lg leading-tight font-semibold text-[#1c1917]">
                InmoAndes
              </p>
              <p className="text-xs text-[#57534e]">Portal Inmobiliario · Bolivia</p>
            </div>
          </div>

          <div className="mb-6 flex items-center justify-between lg:mb-8">
            <Link
              href="/"
              className="inline-flex items-center gap-2 text-sm font-medium text-[#57534e] transition hover:text-[#163832]"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              <span>Volver al portal público</span>
            </Link>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#d6d3cd] bg-white px-3 py-1 text-xs font-semibold text-[#163832]">
              <ShieldCheck className="h-3.5 w-3.5 text-[#9a4a1c]" aria-hidden="true" />
              Personal autorizado
            </span>
          </div>

          <div className="rounded-2xl border border-[#d6d3cd] bg-white p-6 shadow-sm sm:p-8">
            <div className="mb-6">
              <p className="text-xs font-semibold tracking-wider text-[#9a4a1c] uppercase">
                Panel de gestión interna
              </p>
              <h1 className="mt-2 font-serif text-3xl font-semibold tracking-tight text-[#1c1917]">
                Iniciar sesión
              </h1>
              <p className="mt-2 text-sm text-[#57534e]">
                Ingresa con tu correo institucional para gestionar propiedades o revisar
                publicaciones.
              </p>
            </div>

            <FormularioIngreso rutaSiguiente={rutaSiguiente} />

            <div className="mt-6 border-t border-[#e7e5e4] pt-5 text-xs leading-relaxed text-[#57534e]">
              <p>
                Esta plataforma no cuenta con registro público. Si eres agente o supervisor y
                necesitas acceso, solicita tus credenciales a la administración.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Panel editorial institucional: visible solo en escritorio (oculto en versión móvil) */}
      <aside className="hidden bg-[#163832] px-6 py-12 text-[#f8f6f1] sm:px-10 lg:order-1 lg:col-span-6 lg:flex lg:flex-col lg:justify-between lg:px-14 lg:py-16">
        <div>
          <div className="inline-flex items-center gap-3">
            <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[#9a4a1c] text-white">
              <Building2 className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <p className="font-serif text-xl font-semibold tracking-tight text-white">
                InmoAndes
              </p>
              <p className="text-xs text-[#d6e4df]">Portal Inmobiliario de Bolivia</p>
            </div>
          </div>

          <div className="mt-12 max-w-[46ch] lg:mt-20">
            <p className="text-xs font-semibold tracking-widest text-[#f3b58c] uppercase">
              Flujo editorial verificado
            </p>
            <h2 className="mt-3 font-serif text-3xl leading-tight font-semibold text-white sm:text-4xl">
              Control integral desde el registro hasta la publicación oficial.
            </h2>
            <p className="mt-4 text-base leading-relaxed text-[#d6e4df]">
              Cada propiedad publicada en el portal atraviesa una revisión formal para garantizar
              información precisa, fotografías verificadas y conversión automática a bolivianos con
              el tipo de cambio oficial del Banco Central de Bolivia.
            </p>
          </div>

          <ul className="mt-10 space-y-4 text-sm text-[#e8f0ed]">
            <li className="flex items-start gap-3">
              <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-[#f3b58c]" aria-hidden="true" />
              <span>
                <strong className="font-semibold text-white">Agentes inmobiliarios:</strong>{' '}
                registran sus propiedades, corrigen observaciones y envían a revisión.
              </span>
            </li>
            <li className="flex items-start gap-3">
              <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-[#f3b58c]" aria-hidden="true" />
              <span>
                <strong className="font-semibold text-white">Supervisores:</strong> evalúan
                solicitudes pendientes, aprueban publicaciones o devuelven con observaciones.
              </span>
            </li>
            <li className="flex items-start gap-3">
              <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-[#f3b58c]" aria-hidden="true" />
              <span>
                <strong className="font-semibold text-white">Sesiones protegidas:</strong> acceso
                mediante token firmado en cookie HttpOnly y verificación de rol en servidor.
              </span>
            </li>
          </ul>
        </div>

        <p className="mt-12 text-xs text-[#b7cfc7]">
          © {new Date().getFullYear()} InmoAndes Bolivia · Acceso interno protegido
        </p>
      </aside>
    </main>
  );
}
