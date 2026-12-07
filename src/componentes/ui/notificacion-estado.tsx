'use client';

import { AlertCircle, CheckCircle2, X } from 'lucide-react';

import { combinarClases } from '@/librerias/clases';

interface PropiedadesNotificacionEstado {
  tipo: 'exito' | 'error';
  titulo?: string;
  mensaje: string;
  onCerrar?: () => void;
  className?: string;
}

export function NotificacionEstado({
  tipo,
  titulo,
  mensaje,
  onCerrar,
  className,
}: PropiedadesNotificacionEstado) {
  const esError = tipo === 'error';

  return (
    <div
      role={esError ? 'alert' : 'status'}
      aria-live={esError ? 'assertive' : 'polite'}
      className={combinarClases(
        'flex items-start justify-between gap-3 rounded-2xl border px-4 py-3.5 text-sm shadow-xs',
        esError
          ? 'border-[#b91c1c] bg-[#fef2f2] text-[#991b1b]'
          : 'border-[#166534]/50 bg-[#f0fdf4] text-[#14532d]',
        className
      )}
    >
      <div className="flex items-start gap-3">
        {esError ? (
          <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-[#b91c1c]" aria-hidden="true" />
        ) : (
          <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-[#166534]" aria-hidden="true" />
        )}
        <div>
          {titulo ? <p className="font-semibold">{titulo}</p> : null}
          <p className={titulo ? 'mt-0.5' : 'font-medium'}>{mensaje}</p>
        </div>
      </div>

      {onCerrar ? (
        <button
          type="button"
          onClick={onCerrar}
          aria-label="Cerrar aviso"
          className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg transition hover:bg-black/5"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      ) : null}
    </div>
  );
}
