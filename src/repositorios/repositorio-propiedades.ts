import { EstadoPropiedad, Prisma } from '@prisma/client';

import { clientePrisma } from '@/repositorios/cliente-prisma';
import type {
  FiltrosPropiedadesAgente,
  FiltrosPropiedadesPublicas,
} from '@/validaciones/propiedades';

export const seleccionPropiedadGestion = {
  id: true,
  titulo: true,
  imagenPrincipal: true,
  fechaPublicacion: true,
  ciudad: true,
  zona: true,
  agenteId: true,
  descripcion: true,
  categoriaId: true,
  precioUsd: true,
  tipoCambioAplicado: true,
  precioBob: true,
  fechaTipoCambio: true,
  estado: true,
  creadoEn: true,
  actualizadoEn: true,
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
      correo: true,
      telefono: true,
    },
  },
  revisiones: {
    orderBy: { creadoEn: 'desc' as const },
    select: {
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
    },
  },
  imagenes: {
    orderBy: { orden: 'asc' as const },
    select: {
      url: true,
      orden: true,
    },
  },
} satisfies Prisma.PropiedadSelect;

export const seleccionPropiedadPublica = {
  id: true,
  titulo: true,
  imagenPrincipal: true,
  fechaPublicacion: true,
  ciudad: true,
  zona: true,
  descripcion: true,
  precioUsd: true,
  tipoCambioAplicado: true,
  precioBob: true,
  fechaTipoCambio: true,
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
      correo: true,
      telefono: true,
    },
  },
  imagenes: {
    orderBy: { orden: 'asc' as const },
    select: {
      url: true,
      orden: true,
    },
  },
} satisfies Prisma.PropiedadSelect;

export type PropiedadGestionBd = Prisma.PropiedadGetPayload<{
  select: typeof seleccionPropiedadGestion;
}>;

export type PropiedadPublicaBd = Prisma.PropiedadGetPayload<{
  select: typeof seleccionPropiedadPublica;
}>;

export async function listarPropiedadesPublicasBd(
  filtros: FiltrosPropiedadesPublicas
): Promise<{ registros: PropiedadPublicaBd[]; total: number }> {
  const condiciones: Prisma.PropiedadWhereInput = {
    estado: EstadoPropiedad.APROBADA,
    ...(filtros.categoriaId ? { categoriaId: filtros.categoriaId } : {}),
    ...(filtros.busqueda
      ? {
          OR: [
            { titulo: { contains: filtros.busqueda, mode: 'insensitive' } },
            { ciudad: { contains: filtros.busqueda, mode: 'insensitive' } },
            { zona: { contains: filtros.busqueda, mode: 'insensitive' } },
          ],
        }
      : {}),
  };

  const salto = (filtros.pagina - 1) * filtros.limite;

  const [registros, total] = await Promise.all([
    clientePrisma.propiedad.findMany({
      where: condiciones,
      select: seleccionPropiedadPublica,
      orderBy: [{ fechaPublicacion: 'desc' }, { creadoEn: 'desc' }],
      skip: salto,
      take: filtros.limite,
    }),
    clientePrisma.propiedad.count({ where: condiciones }),
  ]);

  return { registros, total };
}

export async function buscarPropiedadPublicaPorIdBd(
  id: string
): Promise<PropiedadPublicaBd | null> {
  return clientePrisma.propiedad.findFirst({
    where: {
      id,
      estado: EstadoPropiedad.APROBADA,
    },
    select: seleccionPropiedadPublica,
  });
}

export async function listarPropiedadesDeAgenteBd(
  agenteId: string,
  filtros: FiltrosPropiedadesAgente
): Promise<{ registros: PropiedadGestionBd[]; total: number }> {
  const condiciones: Prisma.PropiedadWhereInput = {
    agenteId,
    ...(filtros.estado ? { estado: filtros.estado } : {}),
    ...(filtros.busqueda
      ? {
          OR: [
            { titulo: { contains: filtros.busqueda, mode: 'insensitive' } },
            { ciudad: { contains: filtros.busqueda, mode: 'insensitive' } },
            { zona: { contains: filtros.busqueda, mode: 'insensitive' } },
          ],
        }
      : {}),
  };

  const salto = (filtros.pagina - 1) * filtros.limite;

  const [registros, total] = await Promise.all([
    clientePrisma.propiedad.findMany({
      where: condiciones,
      select: seleccionPropiedadGestion,
      orderBy: { actualizadoEn: 'desc' },
      skip: salto,
      take: filtros.limite,
    }),
    clientePrisma.propiedad.count({ where: condiciones }),
  ]);

  return { registros, total };
}

export async function buscarPropiedadPorIdBd(id: string): Promise<PropiedadGestionBd | null> {
  return clientePrisma.propiedad.findUnique({
    where: { id },
    select: seleccionPropiedadGestion,
  });
}

export async function crearPropiedadBd(datos: {
  titulo: string;
  imagenPrincipal: string | null;
  imagenesGaleria: string[];
  ciudad: string;
  zona: string;
  agenteId: string;
  descripcion: string;
  categoriaId: string;
  precioUsd: Prisma.Decimal;
  tipoCambioAplicado: Prisma.Decimal;
  precioBob: Prisma.Decimal;
  fechaTipoCambio: Date;
}): Promise<PropiedadGestionBd> {
  const { imagenesGaleria, ...camposPropiedad } = datos;
  return clientePrisma.propiedad.create({
    data: {
      ...camposPropiedad,
      estado: EstadoPropiedad.BORRADOR,
      fechaPublicacion: null,
      ...(imagenesGaleria.length > 0
        ? {
            imagenes: {
              create: imagenesGaleria.map((url, indice) => ({
                url,
                orden: indice,
              })),
            },
          }
        : {}),
    },
    select: seleccionPropiedadGestion,
  });
}

export async function actualizarPropiedadBd(
  id: string,
  datos: {
    titulo: string;
    imagenPrincipal: string | null;
    imagenesGaleria: string[];
    ciudad: string;
    zona: string;
    descripcion: string;
    categoriaId: string;
    precioUsd: Prisma.Decimal;
    tipoCambioAplicado: Prisma.Decimal;
    precioBob: Prisma.Decimal;
    fechaTipoCambio: Date;
    estado?: EstadoPropiedad;
    fechaPublicacion?: Date | null;
  }
): Promise<PropiedadGestionBd> {
  const { imagenesGaleria, ...camposPropiedad } = datos;
  return clientePrisma.propiedad.update({
    where: { id },
    data: {
      ...camposPropiedad,
      imagenes: {
        deleteMany: {},
        create: imagenesGaleria.map((url, indice) => ({
          url,
          orden: indice,
        })),
      },
    },
    select: seleccionPropiedadGestion,
  });
}

export async function actualizarEstadoPropiedadBd(
  id: string,
  estado: EstadoPropiedad
): Promise<PropiedadGestionBd> {
  return clientePrisma.propiedad.update({
    where: { id },
    data: { estado },
    select: seleccionPropiedadGestion,
  });
}

export async function eliminarPropiedadBd(id: string): Promise<void> {
  await clientePrisma.propiedad.delete({
    where: { id },
  });
}

export async function contarPropiedadesAgentePorEstadoBd(
  agenteId: string
): Promise<Array<{ estado: EstadoPropiedad; cantidad: number }>> {
  const agrupado = await clientePrisma.propiedad.groupBy({
    by: ['estado'],
    where: { agenteId },
    _count: { _all: true },
  });

  return agrupado.map((fila) => ({
    estado: fila.estado,
    cantidad: fila._count._all,
  }));
}
