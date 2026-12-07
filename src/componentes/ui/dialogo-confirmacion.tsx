'use client';

import { AlertTriangle, Loader2 } from 'lucide-react';
import { useEffect, useId, useRef } from 'react';

interface PropiedadesDialogoConfirmacion {
  abierto: boolean;
  titulo: string;
  descripcion: string;
  etiquetaConfirmar?: string;
  etiquetaCancelar?: string;
  procesando?: boolean;
  onCancelar: () => void;
  onConfirmar: () => void;
}

/**
 * Diálogo modal nativo `<dialog>` para confirmaciones destructivas (Modern Web Guidance):
 * - Usa `showModal()` sin `role="dialog"` ni `aria-modal` redundantes.
 * - Enfoca inicialmente la acción segura ("Cancelar").
 * - Restaura automáticamente el foco al elemento invocador al cerrarse.
 */
export function DialogoConfirmacion({
  abierto,
  titulo,
  descripcion,
  etiquetaConfirmar = 'Confirmar',
  etiquetaCancelar = 'Cancelar',
  procesando = false,
  onCancelar,
  onConfirmar,
}: PropiedadesDialogoConfirmacion) {
  const referenciaDialogo = useRef<HTMLDialogElement>(null);
  const idTitulo = useId();
  const idDescripcion = useId();

  useEffect(() => {
    const dialogo = referenciaDialogo.current;
    if (!dialogo) {
      return;
    }

    if (abierto && !dialogo.open) {
      dialogo.showModal();
    } else if (!abierto && dialogo.open) {
      dialogo.close();
    }
  }, [abierto]);

  return (
    <dialog
      ref={referenciaDialogo}
      aria-labelledby={idTitulo}
      aria-describedby={idDescripcion}
      onCancel={(evento) => {
        evento.preventDefault();
        if (!procesando) {
          onCancelar();
        }
      }}
      className="m-auto w-[min(92vw,28rem)] rounded-2xl border border-[#d6d3cd] bg-white p-0 text-[#1c1917] shadow-2xl"
    >
      <div className="p-6">
        <div className="flex items-start gap-3.5">
          <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[#b91c1c]/30 bg-[#fef2f2] text-[#b91c1c]">
            <AlertTriangle className="h-5 w-5" aria-hidden="true" />
          </span>
          <div>
            <h1 id={idTitulo} className="font-serif text-xl font-semibold text-[#1c1917]">
              {titulo}
            </h1>
            <p id={idDescripcion} className="mt-2 text-sm leading-relaxed text-[#57534e]">
              {descripcion}
            </p>
          </div>
        </div>

        <div className="mt-6 flex flex-wrap justify-end gap-2.5 border-t border-[#ece7de] pt-4">
          <button
            type="button"
            autoFocus
            disabled={procesando}
            onClick={onCancelar}
            className="inline-flex min-h-[2.5rem] items-center justify-center rounded-xl border border-[#78716c] bg-white px-4 py-2 text-sm font-semibold text-[#1c1917] transition hover:bg-[#f1ede4] disabled:opacity-60"
          >
            {etiquetaCancelar}
          </button>
          <button
            type="button"
            disabled={procesando}
            onClick={onConfirmar}
            className="inline-flex min-h-[2.5rem] items-center justify-center gap-2 rounded-xl bg-[#b91c1c] px-4 py-2 text-sm font-semibold text-white transition hover:bg-[#991b1b] disabled:cursor-not-allowed disabled:opacity-70"
          >
            {procesando ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                <span>Eliminando...</span>
              </>
            ) : (
              <span>{etiquetaConfirmar}</span>
            )}
          </button>
        </div>
      </div>
    </dialog>
  );
}
