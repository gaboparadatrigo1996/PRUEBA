import type { Metadata } from 'next';
import { redirect } from 'next/navigation';

import { Paginacion } from '@/componentes/compartidos/paginacion';
import { ListaPropiedadesAgente } from '@/componentes/panel/lista-propiedades-agente';
import { obtenerSesion } from '@/librerias/sesion';
import {
  obtenerConteoPropiedadesAgente,
  obtenerPropiedadesDelAgente,
} from '@/servicios/servicio-propiedades';
import { esquemaFiltrosAgente } from '@/validaciones/propiedades';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Panel del Agente',
  description: 'Gestión de propiedades asignadas al agente inmobiliario.',
};

interface PropiedadesPaginaAgente {
  searchParams: Promise<{
    estado?: string | string[];
    pagina?: string | string[];
    aviso?: string | string[];
  }>;
}

function tomarTexto(valor: string | string[] | undefined): string | undefined {
  return typeof valor === 'string' ? valor : Array.isArray(valor) ? valor[0] : undefined;
}

export default async function PaginaPanelAgente({ searchParams }: PropiedadesPaginaAgente) {
  const sesion = await obtenerSesion();
  if (!sesion) {
    redirect('/ingresar?siguiente=/panel/agente');
  }
  if (sesion.rol !== 'AGENTE') {
    redirect('/acceso-denegado');
  }

  const parametros = await searchParams;
  const estadoCrudo = tomarTexto(parametros.estado);
  const paginaCruda = tomarTexto(parametros.pagina);
  const avisoInicial = tomarTexto(parametros.aviso);

  const validacion = esquemaFiltrosAgente.safeParse({
    estado: estadoCrudo,
    pagina: paginaCruda,
    limite: 12,
  });

  const filtros = validacion.success
    ? validacion.data
    : { estado: undefined, busqueda: undefined, pagina: 1, limite: 12 };

  const [resultado, conteo] = await Promise.all([
    obtenerPropiedadesDelAgente(sesion.id, filtros),
    obtenerConteoPropiedadesAgente(sesion.id),
  ]);

  return (
    <main>
      <ListaPropiedadesAgente
        propiedades={resultado.elementos}
        estadoFiltro={filtros.estado}
        conteo={conteo}
        avisoInicial={avisoInicial}
      />

      <Paginacion
        paginacion={resultado.paginacion}
        rutaBase="/panel/agente"
        parametrosActuales={{
          estado: filtros.estado,
        }}
      />
    </main>
  );
}
