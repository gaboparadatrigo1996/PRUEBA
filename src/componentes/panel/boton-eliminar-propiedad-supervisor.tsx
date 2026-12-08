'use client';

import { Trash2 } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useState } from 'react';

import { DialogoConfirmacion } from '@/componentes/ui/dialogo-confirmacion';
import { NotificacionEstado } from '@/componentes/ui/notificacion-estado';
import { combinarClases } from '@/librerias/clases';
import type { EstadoPropiedad, RespuestaApi } from '@/tipos/dominio';

interface PropiedadesBotonEliminarSupervisor {
  propiedadId: string;
  tituloPropiedad: string;
  estadoPropiedad: EstadoPropiedad;
  /** `compacto` para tarjetas de bandeja/historial; `panel` para la vista de detalle del supervisor */
  variante?: 'compacto' | 'panel';
  /** Si se define, redirige tras eliminar en lugar de solo refrescar la vista actual */
  redirigirA?: string;
}

/**
 * Botón de eliminación exclusiva del Supervisor con diálogo nativo de confirmación `<dialog>`.
 * Permite eliminar propiedades en cualquier estado (incluidas aprobadas y en revisión).
 */
export function BotonEliminarPropiedadSupervisor({
  propiedadId,
  tituloPropiedad,
  estadoPropiedad,
  variante = 'compacto',
  redirigirA,
}: PropiedadesBotonEliminarSupervisor) {
  const router = useRouter();
  const [confirmando, setConfirmando] = useState(false);
  const [eliminando, setEliminando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function confirmarEliminacion(): Promise<void> {
    if (eliminando) {
      return;
    }

    setError(null);
    setEliminando(true);

    try {
      const respuesta = await fetch(`/api/propiedades/${propiedadId}`, {
        method: 'DELETE',
      });
      const cuerpo = (await respuesta.json()) as RespuestaApi<{ mensaje: string }>;

      if (!respuesta.ok || !cuerpo.exito) {
        setError(
          !cuerpo.exito ? cuerpo.error.mensaje : 'No se pudo eliminar la propiedad seleccionada.'
        );
        setConfirmando(false);
        return;
      }

      setConfirmando(false);
      if (redirigirA) {
        router.push(redirigirA);
      }
      router.refresh();
    } catch {
      setError('No se pudo conectar con el servidor para eliminar la propiedad.');
      setConfirmando(false);
    } finally {
      setEliminando(false);
    }
  }

  const descripcionModal =
    estadoPropiedad === 'APROBADA'
      ? `Se eliminará permanentemente «${tituloPropiedad}» del portal público, junto con su galería e historial de revisiones. Esta acción no se puede deshacer.`
      : `Se eliminará permanentemente «${tituloPropiedad}» junto con su galería e historial de revisiones. Esta acción no se puede deshacer.`;

  return (
    <>
      {error ? (
        <NotificacionEstado tipo="error" mensaje={error} onCerrar={() => setError(null)} />
      ) : null}

      <button
        type="button"
        disabled={eliminando}
        onClick={() => setConfirmando(true)}
        aria-label={`Eliminar propiedad: ${tituloPropiedad}`}
        className={combinarClases(
          'inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-[#b91c1c]/40 bg-white font-semibold text-[#b91c1c] transition-colors hover:border-[#b91c1c] hover:bg-[#fef2f2] disabled:cursor-not-allowed disabled:opacity-60',
          variante === 'panel'
            ? 'min-h-[2.75rem] w-full px-4 py-2.5 text-sm'
            : 'min-h-[2.25rem] px-3 py-1.5 text-xs'
        )}
      >
        <Trash2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        <span>{variante === 'panel' ? 'Eliminar propiedad permanentemente' : 'Eliminar'}</span>
      </button>

      <DialogoConfirmacion
        abierto={confirmando}
        titulo="¿Eliminar esta propiedad?"
        descripcion={descripcionModal}
        etiquetaConfirmar="Sí, eliminar propiedad"
        etiquetaCancelar="Cancelar"
        procesando={eliminando}
        onCancelar={() => setConfirmando(false)}
        onConfirmar={() => void confirmarEliminacion()}
      />
    </>
  );
}
