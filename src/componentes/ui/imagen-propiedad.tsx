import { Building2 } from 'lucide-react';
import Image from 'next/image';

import { combinarClases } from '@/librerias/clases';

interface PropiedadesImagenPropiedad {
  src: string | null;
  alt: string;
  sizes: string;
  prioritaria?: boolean;
  className?: string;
  etiquetaSinImagen?: string;
}

/**
 * Renderiza la imagen principal con `next/image` optimizado para URLs externas
 * y soporte directo para archivos almacenados en `/api/archivos/...`.
 * Si la propiedad no tiene imagen, muestra un marcador editorial limpio.
 */
export function ImagenPropiedad({
  src,
  alt,
  sizes,
  prioritaria = false,
  className,
  etiquetaSinImagen = 'Fotografía pendiente',
}: PropiedadesImagenPropiedad) {
  if (!src) {
    return (
      <div
        role="img"
        aria-label={alt}
        className={combinarClases(
          'relative flex aspect-[16/10] w-full flex-col items-center justify-center gap-2.5 overflow-hidden bg-gradient-to-br from-[#efeae0] via-[#e6dfd2] to-[#dcd3c2] px-6 text-center text-[#57534e]',
          className
        )}
      >
        <span className="inline-flex h-12 w-12 items-center justify-center rounded-2xl border border-[#c7bfb0] bg-white/80 text-[#163832] shadow-xs">
          <Building2 className="h-6 w-6" aria-hidden="true" />
        </span>
        <span className="text-xs font-semibold tracking-wider text-[#57534e] uppercase">
          {etiquetaSinImagen}
        </span>
      </div>
    );
  }

  const esArchivoLocal = src.startsWith('/api/archivos/');

  return (
    <div
      className={combinarClases(
        'relative aspect-[16/10] w-full overflow-hidden bg-[#ebe6dc]',
        className
      )}
    >
      <Image
        src={src}
        alt={alt}
        fill
        sizes={sizes}
        priority={prioritaria}
        decoding={prioritaria ? 'sync' : 'async'}
        fetchPriority={prioritaria ? 'high' : undefined}
        unoptimized={esArchivoLocal}
        className="object-cover transition-transform duration-300 ease-out group-hover:scale-[1.03]"
      />
    </div>
  );
}
