import { CheckCircle2, Clock, FileEdit, RotateCcw, Tag } from 'lucide-react';

import { combinarClases } from '@/librerias/clases';
import type { EstadoPropiedad } from '@/tipos/dominio';

interface ConfiguracionVisualEstado {
  etiqueta: string;
  clases: string;
  Icono: typeof FileEdit;
}

const MAPA_ESTADOS: Record<EstadoPropiedad, ConfiguracionVisualEstado> = {
  BORRADOR: {
    etiqueta: 'Borrador',
    clases: 'border-[#d6d3d1] bg-[#f5f5f4] text-[#44403c]',
    Icono: FileEdit,
  },
  EN_REVISION: {
    etiqueta: 'En revisión',
    clases: 'border-[#93c5fd] bg-[#eff6ff] text-[#1d4ed8]',
    Icono: Clock,
  },
  DEVUELTA: {
    etiqueta: 'Devuelta',
    clases: 'border-[#fdba74] bg-[#fff7ed] text-[#9a3412]',
    Icono: RotateCcw,
  },
  APROBADA: {
    etiqueta: 'Aprobada',
    clases: 'border-[#86efac] bg-[#f0fdf4] text-[#166534]',
    Icono: CheckCircle2,
  },
};

interface PropiedadesInsigniaEstado {
  estado: EstadoPropiedad;
  className?: string;
}

/**
 * Insignia accesible para el estado editorial (comunica mediante ícono, borde y texto, nunca solo color).
 */
export function InsigniaEstado({ estado, className }: PropiedadesInsigniaEstado) {
  const { etiqueta, clases, Icono } = MAPA_ESTADOS[estado];
  return (
    <span
      className={combinarClases(
        'inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold leading-none',
        clases,
        className
      )}
    >
      <Icono className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      <span>{etiqueta}</span>
    </span>
  );
}

interface PropiedadesInsigniaCategoria {
  nombre: string;
  className?: string;
}

export function InsigniaCategoria({ nombre, className }: PropiedadesInsigniaCategoria) {
  return (
    <span
      className={combinarClases(
        'inline-flex items-center gap-1.5 rounded-full border border-[#d6d3cd] bg-[#f8f6f1] px-3 py-1 text-xs font-semibold text-[#163832]',
        className
      )}
    >
      <Tag className="h-3 w-3 shrink-0 text-[#9a4a1c]" aria-hidden="true" />
      <span>{nombre}</span>
    </span>
  );
}
