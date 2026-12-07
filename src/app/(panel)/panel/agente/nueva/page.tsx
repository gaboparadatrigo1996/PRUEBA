import type { Metadata } from 'next';
import { redirect } from 'next/navigation';

import {
  FormularioPropiedad,
  type InfoTipoCambioPreview,
} from '@/componentes/propiedades/formulario-propiedad';
import { obtenerSesion } from '@/librerias/sesion';
import { obtenerCatalogoCategorias } from '@/servicios/servicio-categorias';
import { obtenerTipoCambioOficial } from '@/servicios/servicio-tipo-cambio';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Nueva propiedad',
  description: 'Registra una nueva propiedad inmobiliaria en estado Borrador.',
};

export default async function PaginaNuevaPropiedad() {
  const sesion = await obtenerSesion();
  if (!sesion) {
    redirect('/ingresar?siguiente=/panel/agente/nueva');
  }
  if (sesion.rol !== 'AGENTE') {
    redirect('/acceso-denegado');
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
        modo="crear"
        categorias={categorias}
        tipoCambioInicial={tipoCambioInicial}
      />
    </main>
  );
}
