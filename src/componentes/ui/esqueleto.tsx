import { combinarClases } from '@/librerias/clases';

interface PropiedadesEsqueletoBloque {
  className?: string;
}

/**
 * Marcador de carga reutilizable con soporte de movimiento reducido y alto contraste.
 */
export function EsqueletoBloque({ className }: PropiedadesEsqueletoBloque) {
  return (
    <div
      aria-hidden="true"
      className={combinarClases('esqueleto-pulso animate-pulse rounded-lg bg-[#e7e2d9]', className)}
    />
  );
}
