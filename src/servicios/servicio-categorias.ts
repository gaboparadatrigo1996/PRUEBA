import { ErrorConflictoEstado, ErrorNoEncontrado } from '@/librerias/errores';
import {
  actualizarCategoriaBd,
  buscarCategoriaPorIdBd,
  buscarCategoriaPorNombreInsensibleBd,
  contarPropiedadesPorCategoriaBd,
  crearCategoriaBd,
  eliminarCategoriaBd,
  listarCategoriasBd,
  listarCategoriasConConteoBd,
} from '@/repositorios/repositorio-categorias';
import type { CategoriaConConteoDto, CategoriaDto } from '@/tipos/dominio';
import type { DatosActualizarCategoria, DatosCrearCategoria } from '@/validaciones/categorias';

export async function obtenerCatalogoCategorias(): Promise<CategoriaDto[]> {
  return listarCategoriasBd();
}

export async function obtenerCategoriasConConteo(): Promise<CategoriaConConteoDto[]> {
  return listarCategoriasConConteoBd();
}

export async function crearCategoriaPorSupervisor(
  datos: DatosCrearCategoria
): Promise<CategoriaConConteoDto> {
  const duplicada = await buscarCategoriaPorNombreInsensibleBd(datos.nombre);
  if (duplicada) {
    throw new ErrorConflictoEstado(
      `Ya existe una categoría registrada con el nombre «${duplicada.nombre}».`
    );
  }

  return crearCategoriaBd({
    nombre: datos.nombre,
    descripcion: datos.descripcion ?? null,
  });
}

export async function actualizarCategoriaPorSupervisor(
  id: string,
  datos: DatosActualizarCategoria
): Promise<CategoriaConConteoDto> {
  const existente = await buscarCategoriaPorIdBd(id);
  if (!existente) {
    throw new ErrorNoEncontrado('La categoría solicitada no existe.');
  }

  const duplicada = await buscarCategoriaPorNombreInsensibleBd(datos.nombre, id);
  if (duplicada) {
    throw new ErrorConflictoEstado(`Ya existe otra categoría con el nombre «${duplicada.nombre}».`);
  }

  return actualizarCategoriaBd(id, {
    nombre: datos.nombre,
    descripcion: datos.descripcion ?? null,
  });
}

export async function eliminarCategoriaPorSupervisor(id: string): Promise<void> {
  const existente = await buscarCategoriaPorIdBd(id);
  if (!existente) {
    throw new ErrorNoEncontrado('La categoría solicitada no existe.');
  }

  const totalAsociadas = await contarPropiedadesPorCategoriaBd(id);
  if (totalAsociadas > 0) {
    throw new ErrorConflictoEstado(
      `No puedes eliminar «${existente.nombre}» porque tiene ${totalAsociadas} propiedad(es) asociada(s).`
    );
  }

  await eliminarCategoriaBd(id);
}
