import type { Metadata } from 'next';
import { redirect } from 'next/navigation';

import { Paginacion } from '@/componentes/compartidos/paginacion';
import { ListaPropiedadesAgente } from '@/componentes/panel/lista-propiedades-agente';
import { obtenerPrimerParametroUrl } from '@/librerias/parametros-url';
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

export default async function PaginaPanelAgente({ searchParams }: PropiedadesPaginaAgente) {
  const sesion = await obtenerSesion();
  if (!sesion) {
    redirect('/ingresar?siguiente=/panel/agente');
  }
  if (sesion.rol !== 'AGENTE') {
    redirect('/acceso-denegado');
  }

  const parametros = await searchParams;
  const estadoCrudo = obtenerPrimerParametroUrl(parametros.estado);
  const paginaCruda = obtenerPrimerParametroUrl(parametros.pagina);
  const avisoInicial = obtenerPrimerParametroUrl(parametros.aviso);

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
    <main id="contenido-principal" tabIndex={-1} className="focus:outline-none">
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
