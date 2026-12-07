import { clientePrisma } from '@/repositorios/cliente-prisma';
import type { CategoriaConConteoDto, CategoriaDto } from '@/tipos/dominio';

export async function listarCategoriasBd(): Promise<CategoriaDto[]> {
  return clientePrisma.categoria.findMany({
    select: {
      id: true,
      nombre: true,
      descripcion: true,
    },
    orderBy: { nombre: 'asc' },
  });
}

export async function listarCategoriasConConteoBd(): Promise<CategoriaConConteoDto[]> {
  const registros = await clientePrisma.categoria.findMany({
    select: {
      id: true,
      nombre: true,
      descripcion: true,
      _count: {
        select: { propiedades: true },
      },
    },
    orderBy: { nombre: 'asc' },
  });

  return registros.map((item) => ({
    id: item.id,
    nombre: item.nombre,
    descripcion: item.descripcion,
    totalPropiedades: item._count.propiedades,
  }));
}

export async function buscarCategoriaPorIdBd(id: string): Promise<CategoriaDto | null> {
  return clientePrisma.categoria.findUnique({
    where: { id },
    select: {
      id: true,
      nombre: true,
      descripcion: true,
    },
  });
}

export async function buscarCategoriaPorNombreInsensibleBd(
  nombre: string,
  excluirId?: string
): Promise<CategoriaDto | null> {
  return clientePrisma.categoria.findFirst({
    where: {
      nombre: { equals: nombre, mode: 'insensitive' },
      ...(excluirId ? { id: { not: excluirId } } : {}),
    },
    select: {
      id: true,
      nombre: true,
      descripcion: true,
    },
  });
}

export async function contarPropiedadesPorCategoriaBd(categoriaId: string): Promise<number> {
  return clientePrisma.propiedad.count({
    where: { categoriaId },
  });
}

export async function crearCategoriaBd(datos: {
  nombre: string;
  descripcion: string | null;
}): Promise<CategoriaConConteoDto> {
  const creada = await clientePrisma.categoria.create({
    data: {
      nombre: datos.nombre,
      descripcion: datos.descripcion,
    },
    select: {
      id: true,
      nombre: true,
      descripcion: true,
    },
  });

  return { ...creada, totalPropiedades: 0 };
}

export async function actualizarCategoriaBd(
  id: string,
  datos: { nombre: string; descripcion: string | null }
): Promise<CategoriaConConteoDto> {
  const actualizada = await clientePrisma.categoria.update({
    where: { id },
    data: {
      nombre: datos.nombre,
      descripcion: datos.descripcion,
    },
    select: {
      id: true,
      nombre: true,
      descripcion: true,
      _count: {
        select: { propiedades: true },
      },
    },
  });

  return {
    id: actualizada.id,
    nombre: actualizada.nombre,
    descripcion: actualizada.descripcion,
    totalPropiedades: actualizada._count.propiedades,
  };
}

export async function eliminarCategoriaBd(id: string): Promise<void> {
  await clientePrisma.categoria.delete({
    where: { id },
  });
}
