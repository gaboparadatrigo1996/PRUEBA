import { clientePrisma } from '@/repositorios/cliente-prisma';
import type { CategoriaDto } from '@/tipos/dominio';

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
