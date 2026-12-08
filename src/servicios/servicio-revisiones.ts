import { EstadoPropiedad } from '@prisma/client';

import { ErrorNoEncontrado } from '@/librerias/errores';
import { exigirTransicionValida } from '@/librerias/maquina-estados';
import { buscarPropiedadPorIdBd } from '@/repositorios/repositorio-propiedades';
import {
  aprobarPropiedadTransaccionalBd,
  devolverPropiedadTransaccionalBd,
  listarHistorialRevisionesBd,
  listarPropiedadesPendientesRevisionBd,
  obtenerResumenConteosSupervisorBd,
  type HistorialRevisionBd,
} from '@/repositorios/repositorio-revisiones';
import { mapearPropiedadGestion } from '@/servicios/servicio-propiedades';
import {
  calcularPrecioBolivianos,
  obtenerTipoCambioOficialOpcional,
  type ResultadoTipoCambioOficial,
} from '@/servicios/servicio-tipo-cambio';
import type { PropiedadGestionDto, ResultadoPaginado, RevisionHistorialDto } from '@/tipos/dominio';
import type {
  DatosAprobarPropiedad,
  DatosDevolverPropiedad,
  FiltrosRevisiones,
} from '@/validaciones/revisiones';

function mapearHistorialRevision(
  registro: HistorialRevisionBd,
  tipoCambioVigente?: ResultadoTipoCambioOficial | null
): RevisionHistorialDto {
  const precioBob = tipoCambioVigente
    ? Number(
        calcularPrecioBolivianos(
          registro.propiedad.precioUsd,
          tipoCambioVigente.valorVenta
        ).toFixed(2)
      )
    : Number(registro.propiedad.precioBob.toFixed(2));

  return {
    id: registro.id,
    decision: registro.decision,
    observaciones: registro.observaciones,
    creadoEn: registro.creadoEn.toISOString(),
    supervisor: registro.supervisor,
    propiedad: {
      id: registro.propiedad.id,
      titulo: registro.propiedad.titulo,
      ciudad: registro.propiedad.ciudad,
      zona: registro.propiedad.zona,
      estado: registro.propiedad.estado,
      precioUsd: Number(registro.propiedad.precioUsd.toFixed(2)),
      precioBob,
      fechaPublicacion: registro.propiedad.fechaPublicacion
        ? registro.propiedad.fechaPublicacion.toISOString()
        : null,
      categoria: registro.propiedad.categoria,
      agente: registro.propiedad.agente,
    },
  };
}

export async function obtenerPropiedadesPendientesRevision(
  pagina: number,
  limite: number
): Promise<ResultadoPaginado<PropiedadGestionDto>> {
  const [{ registros, total }, tipoCambioVigente] = await Promise.all([
    listarPropiedadesPendientesRevisionBd(pagina, limite),
    obtenerTipoCambioOficialOpcional(),
  ]);
  return {
    elementos: registros.map((registro) => mapearPropiedadGestion(registro, tipoCambioVigente)),
    paginacion: {
      pagina,
      limite,
      total,
      totalPaginas: Math.max(1, Math.ceil(total / limite)),
    },
  };
}

export async function obtenerHistorialRevisiones(
  filtros: FiltrosRevisiones
): Promise<ResultadoPaginado<RevisionHistorialDto>> {
  const [{ registros, total }, tipoCambioVigente] = await Promise.all([
    listarHistorialRevisionesBd(filtros),
    obtenerTipoCambioOficialOpcional(),
  ]);
  return {
    elementos: registros.map((registro) => mapearHistorialRevision(registro, tipoCambioVigente)),
    paginacion: {
      pagina: filtros.pagina,
      limite: filtros.limite,
      total,
      totalPaginas: Math.max(1, Math.ceil(total / filtros.limite)),
    },
  };
}

export async function obtenerDetallePropiedadParaSupervisor(
  propiedadId: string
): Promise<PropiedadGestionDto> {
  const [propiedad, tipoCambioVigente] = await Promise.all([
    buscarPropiedadPorIdBd(propiedadId),
    obtenerTipoCambioOficialOpcional(),
  ]);
  if (!propiedad) {
    throw new ErrorNoEncontrado('La propiedad solicitada no existe.');
  }
  return mapearPropiedadGestion(propiedad, tipoCambioVigente);
}

/**
 * Aprueba una propiedad EN_REVISION, registra la revisión y asigna `fecha_publicacion` en servidor.
 * Actualiza el equivalente en bolivianos con el tipo de cambio oficial vigente del momento.
 */
export async function aprobarPropiedadPorSupervisor(
  propiedadId: string,
  supervisorId: string,
  datos: DatosAprobarPropiedad
): Promise<PropiedadGestionDto> {
  const [propiedad, tipoCambioVigente] = await Promise.all([
    buscarPropiedadPorIdBd(propiedadId),
    obtenerTipoCambioOficialOpcional(),
  ]);
  if (!propiedad) {
    throw new ErrorNoEncontrado('La propiedad solicitada no existe.');
  }

  exigirTransicionValida(propiedad.estado, EstadoPropiedad.APROBADA);

  const aprobada = await aprobarPropiedadTransaccionalBd({
    propiedadId: propiedad.id,
    supervisorId,
    observaciones: datos.observaciones,
    fechaPublicacion: new Date(),
    ...(tipoCambioVigente
      ? {
          actualizacionTipoCambio: {
            tipoCambioAplicado: tipoCambioVigente.valorVenta,
            precioBob: calcularPrecioBolivianos(propiedad.precioUsd, tipoCambioVigente.valorVenta),
            fechaTipoCambio: tipoCambioVigente.fechaReferencia,
          },
        }
      : {}),
  });

  return mapearPropiedadGestion(aprobada, tipoCambioVigente);
}

/**
 * Devuelve una propiedad EN_REVISION al agente con observaciones obligatorias.
 */
export async function devolverPropiedadPorSupervisor(
  propiedadId: string,
  supervisorId: string,
  datos: DatosDevolverPropiedad
): Promise<PropiedadGestionDto> {
  const propiedad = await buscarPropiedadPorIdBd(propiedadId);
  if (!propiedad) {
    throw new ErrorNoEncontrado('La propiedad solicitada no existe.');
  }

  exigirTransicionValida(propiedad.estado, EstadoPropiedad.DEVUELTA);

  const devuelta = await devolverPropiedadTransaccionalBd({
    propiedadId: propiedad.id,
    supervisorId,
    observaciones: datos.observaciones,
  });

  return mapearPropiedadGestion(devuelta);
}

export async function obtenerResumenSupervisor() {
  return obtenerResumenConteosSupervisorBd();
}
