import { listarCategoriasBd } from '@/repositorios/repositorio-categorias';
import type { CategoriaDto } from '@/tipos/dominio';

export async function obtenerCatalogoCategorias(): Promise<CategoriaDto[]> {
  return listarCategoriasBd();
}
