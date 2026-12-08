import { DecisionRevision, EstadoPropiedad, Prisma } from '@prisma/client';

import { clientePrisma } from '@/repositorios/cliente-prisma';
import {
  seleccionPropiedadGestion,
  type PropiedadGestionBd,
} from '@/repositorios/repositorio-propiedades';
import type { FiltrosRevisiones } from '@/validaciones/revisiones';

const seleccionHistorialRevision = {
  id: true,
  decision: true,
  observaciones: true,
  creadoEn: true,
  supervisor: {
    select: {
      id: true,
      nombreCompleto: true,
    },
  },
  propiedad: {
    select: {
      id: true,
      titulo: true,
      ciudad: true,
      zona: true,
      estado: true,
      precioUsd: true,
      precioBob: true,
      fechaPublicacion: true,
      categoria: {
        select: {
          id: true,
          nombre: true,
        },
      },
      agente: {
        select: {
          id: true,
          nombreCompleto: true,
        },
      },
    },
  },
} satisfies Prisma.RevisionSelect;

export type HistorialRevisionBd = Prisma.RevisionGetPayload<{
  select: typeof seleccionHistorialRevision;
}>;

export async function listarPropiedadesPendientesRevisionBd(
  pagina: number,
  limite: number
): Promise<{ registros: PropiedadGestionBd[]; total: number }> {
  const condiciones: Prisma.PropiedadWhereInput = {
    estado: EstadoPropiedad.EN_REVISION,
  };
  const salto = (pagina - 1) * limite;

  const [registros, total] = await Promise.all([
    clientePrisma.propiedad.findMany({
      where: condiciones,
      select: seleccionPropiedadGestion,
      orderBy: { actualizadoEn: 'asc' },
      skip: salto,
      take: limite,
    }),
    clientePrisma.propiedad.count({ where: condiciones }),
  ]);

  return { registros, total };
}

export async function listarHistorialRevisionesBd(
  filtros: FiltrosRevisiones
): Promise<{ registros: HistorialRevisionBd[]; total: number }> {
  const condiciones: Prisma.RevisionWhereInput = {
    ...(filtros.decision ? { decision: filtros.decision } : {}),
  };
  const salto = (filtros.pagina - 1) * filtros.limite;

  const [registros, total] = await Promise.all([
    clientePrisma.revision.findMany({
      where: condiciones,
      select: seleccionHistorialRevision,
      orderBy: { creadoEn: 'desc' },
      skip: salto,
      take: filtros.limite,
    }),
    clientePrisma.revision.count({ where: condiciones }),
  ]);

  return { registros, total };
}

/**
 * Aprueba la propiedad y registra el dictamen en una única transacción atómica,
 * asignando `fecha_publicacion` en el servidor.
 */
export async function aprobarPropiedadTransaccionalBd(datos: {
  propiedadId: string;
  supervisorId: string;
  observaciones: string | null;
  fechaPublicacion: Date;
  actualizacionTipoCambio?: {
    tipoCambioAplicado: Prisma.Decimal;
    precioBob: Prisma.Decimal;
    fechaTipoCambio: Date;
  };
}): Promise<PropiedadGestionBd> {
  return clientePrisma.$transaction(async (tx) => {
    await tx.revision.create({
      data: {
        propiedadId: datos.propiedadId,
        supervisorId: datos.supervisorId,
        decision: DecisionRevision.APROBADA,
        observaciones: datos.observaciones,
      },
    });

    return tx.propiedad.update({
      where: { id: datos.propiedadId },
      data: {
        estado: EstadoPropiedad.APROBADA,
        fechaPublicacion: datos.fechaPublicacion,
        ...(datos.actualizacionTipoCambio
          ? {
              tipoCambioAplicado: datos.actualizacionTipoCambio.tipoCambioAplicado,
              precioBob: datos.actualizacionTipoCambio.precioBob,
              fechaTipoCambio: datos.actualizacionTipoCambio.fechaTipoCambio,
            }
          : {}),
      },
      select: seleccionPropiedadGestion,
    });
  });
}

/**
 * Devuelve la propiedad al agente con observaciones obligatorias en una transacción atómica.
 */
export async function devolverPropiedadTransaccionalBd(datos: {
  propiedadId: string;
  supervisorId: string;
  observaciones: string;
}): Promise<PropiedadGestionBd> {
  return clientePrisma.$transaction(async (tx) => {
    await tx.revision.create({
      data: {
        propiedadId: datos.propiedadId,
        supervisorId: datos.supervisorId,
        decision: DecisionRevision.DEVUELTA,
        observaciones: datos.observaciones,
      },
    });

    return tx.propiedad.update({
      where: { id: datos.propiedadId },
      data: {
        estado: EstadoPropiedad.DEVUELTA,
        fechaPublicacion: null,
      },
      select: seleccionPropiedadGestion,
    });
  });
}

export async function obtenerResumenConteosSupervisorBd(): Promise<{
  pendientes: number;
  aprobadasHistorial: number;
  devueltasHistorial: number;
}> {
  const [pendientes, revisionesAgrupadas] = await Promise.all([
    clientePrisma.propiedad.count({
      where: { estado: EstadoPropiedad.EN_REVISION },
    }),
    clientePrisma.revision.groupBy({
      by: ['decision'],
      _count: { _all: true },
    }),
  ]);

  let aprobadasHistorial = 0;
  let devueltasHistorial = 0;

  for (const fila of revisionesAgrupadas) {
    if (fila.decision === DecisionRevision.APROBADA) {
      aprobadasHistorial = fila._count._all;
    } else if (fila.decision === DecisionRevision.DEVUELTA) {
      devueltasHistorial = fila._count._all;
    }
  }

  return { pendientes, aprobadasHistorial, devueltasHistorial };
}
