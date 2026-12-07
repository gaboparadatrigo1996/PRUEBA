import { ArrowLeft, Lock } from 'lucide-react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';

import {
  FormularioPropiedad,
  type InfoTipoCambioPreview,
} from '@/componentes/propiedades/formulario-propiedad';
import { InsigniaEstado } from '@/componentes/ui/insignia-estado';
import { ErrorNoAutorizado, ErrorNoEncontrado } from '@/librerias/errores';
import { puedeEditarOEliminarPropiedad } from '@/librerias/maquina-estados';
import { obtenerSesion } from '@/librerias/sesion';
import { obtenerCatalogoCategorias } from '@/servicios/servicio-categorias';
import { obtenerDetallePropiedadDelAgente } from '@/servicios/servicio-propiedades';
import { obtenerTipoCambioOficial } from '@/servicios/servicio-tipo-cambio';
import { esquemaIdUuid } from '@/validaciones/comunes';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Editar propiedad',
  description: 'Actualiza los datos de tu propiedad en Borrador o Devuelta.',
};

interface PropiedadesPaginaEditar {
  params: Promise<{ id: string }>;
}

export default async function PaginaEditarPropiedad({ params }: PropiedadesPaginaEditar) {
  const sesion = await obtenerSesion();
  if (!sesion) {
    redirect('/ingresar');
  }
  if (sesion.rol !== 'AGENTE') {
    redirect('/acceso-denegado');
  }

  const { id } = await params;
  const idValidado = esquemaIdUuid.safeParse(id);
  if (!idValidado.success) {
    notFound();
  }

  let propiedad;
  try {
    propiedad = await obtenerDetallePropiedadDelAgente(idValidado.data, sesion.id);
  } catch (error) {
    if (error instanceof ErrorNoAutorizado) {
      redirect('/acceso-denegado');
    }
    if (error instanceof ErrorNoEncontrado) {
      notFound();
    }
    throw error;
  }

  if (!puedeEditarOEliminarPropiedad(propiedad.estado)) {
    return (
      <main className="mx-auto max-w-xl py-12">
        <section className="rounded-3xl border border-[#d6d3cd] bg-white p-8 text-center shadow-xs">
          <span className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-[#f1ede4] text-[#163832]">
            <Lock className="h-6 w-6" aria-hidden="true" />
          </span>
          <div className="mt-4 flex justify-center">
            <InsigniaEstado estado={propiedad.estado} />
          </div>
          <h1 className="mt-4 font-serif text-2xl font-semibold text-[#1c1917]">
            Esta propiedad no puede editarse actualmente
          </h1>
          <p className="mt-2 text-sm text-[#57534e]">
            Solo es posible editar propiedades en estado <strong>Borrador</strong> o{' '}
            <strong>Devuelta</strong>. «{propiedad.titulo}» se encuentra bloqueada en su estado
            actual.
          </p>
          <Link
            href="/panel/agente"
            className="mt-6 inline-flex min-h-[2.75rem] items-center gap-2 rounded-xl bg-[#163832] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#0f2924]"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>Volver a mis propiedades</span>
          </Link>
        </section>
      </main>
    );
  }

  const [categorias, tipoCambioInicial] = await Promise.all([
    obtenerCatalogoCategorias(),
    obtenerTipoCambioOficial()
      .then<InfoTipoCambioPreview>((res) => ({
        valorVenta: Number(res.valorVenta.toFixed(4)),
        fechaReferencia: res.fechaReferencia.toISOString(),
        fuente: res.fuente,
        origen: res.origen,
        aviso: res.aviso,
      }))
      .catch(() => null),
  ]);

  return (
    <main>
      <FormularioPropiedad
        modo="editar"
        categorias={categorias}
        tipoCambioInicial={tipoCambioInicial}
        propiedadInicial={propiedad}
      />
    </main>
  );
}
