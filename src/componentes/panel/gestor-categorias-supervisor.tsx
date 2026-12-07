'use client';

import { Check, Loader2, Pencil, Plus, Tag, Trash2, X } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';

import { DialogoConfirmacion } from '@/componentes/ui/dialogo-confirmacion';
import { NotificacionEstado } from '@/componentes/ui/notificacion-estado';
import type { CategoriaConConteoDto, RespuestaApi } from '@/tipos/dominio';
import { esquemaActualizarCategoria, esquemaCrearCategoria } from '@/validaciones/categorias';

interface PropiedadesGestorCategorias {
  categoriasIniciales: CategoriaConConteoDto[];
}

export function GestorCategoriasSupervisor({ categoriasIniciales }: PropiedadesGestorCategorias) {
  const router = useRouter();
  const [nombreNuevo, setNombreNuevo] = useState('');
  const [descripcionNueva, setDescripcionNueva] = useState('');
  const [errorCrear, setErrorCrear] = useState<string | null>(null);
  const [creando, setCreando] = useState(false);

  const [editandoId, setEditandoId] = useState<string | null>(null);
  const [nombreEditado, setNombreEditado] = useState('');
  const [descripcionEditada, setDescripcionEditada] = useState('');
  const [guardandoEdicion, setGuardandoEdicion] = useState(false);

  const [categoriaAEliminar, setCategoriaAEliminar] = useState<CategoriaConConteoDto | null>(null);
  const [eliminando, setEliminando] = useState(false);

  const [notificacion, setNotificacion] = useState<{
    tipo: 'exito' | 'error';
    mensaje: string;
  } | null>(null);

  async function manejarCrear(evento: FormEvent<HTMLFormElement>): Promise<void> {
    evento.preventDefault();
    if (creando) return;

    setNotificacion(null);
    const validacion = esquemaCrearCategoria.safeParse({
      nombre: nombreNuevo,
      descripcion: descripcionNueva,
    });

    if (!validacion.success) {
      setErrorCrear(validacion.error.issues[0]?.message ?? 'Revisa los datos ingresados.');
      return;
    }

    setErrorCrear(null);
    setCreando(true);

    try {
      const respuesta = await fetch('/api/categorias', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(validacion.data),
      });
      const cuerpo = (await respuesta.json()) as RespuestaApi<CategoriaConConteoDto>;

      if (!respuesta.ok || !cuerpo.exito) {
        setErrorCrear(!cuerpo.exito ? cuerpo.error.mensaje : 'No se pudo crear la categoría.');
        return;
      }

      setNombreNuevo('');
      setDescripcionNueva('');
      setNotificacion({
        tipo: 'exito',
        mensaje: `Categoría «${cuerpo.datos.nombre}» agregada al catálogo.`,
      });
      router.refresh();
    } catch {
      setErrorCrear('Error de conexión al intentar registrar la categoría.');
    } finally {
      setCreando(false);
    }
  }

  function iniciarEdicion(cat: CategoriaConConteoDto): void {
    setEditandoId(cat.id);
    setNombreEditado(cat.nombre);
    setDescripcionEditada(cat.descripcion ?? '');
    setNotificacion(null);
  }

  async function guardarEdicion(id: string): Promise<void> {
    if (guardandoEdicion) return;

    const validacion = esquemaActualizarCategoria.safeParse({
      nombre: nombreEditado,
      descripcion: descripcionEditada,
    });

    if (!validacion.success) {
      setNotificacion({
        tipo: 'error',
        mensaje: validacion.error.issues[0]?.message ?? 'Datos de categoría inválidos.',
      });
      return;
    }

    setGuardandoEdicion(true);
    try {
      const respuesta = await fetch(`/api/categorias/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(validacion.data),
      });
      const cuerpo = (await respuesta.json()) as RespuestaApi<CategoriaConConteoDto>;

      if (!respuesta.ok || !cuerpo.exito) {
        setNotificacion({
          tipo: 'error',
          mensaje: !cuerpo.exito ? cuerpo.error.mensaje : 'No se pudo actualizar la categoría.',
        });
        return;
      }

      setEditandoId(null);
      setNotificacion({
        tipo: 'exito',
        mensaje: `Categoría «${cuerpo.datos.nombre}» actualizada correctamente.`,
      });
      router.refresh();
    } catch {
      setNotificacion({
        tipo: 'error',
        mensaje: 'Error de conexión al actualizar la categoría.',
      });
    } finally {
      setGuardandoEdicion(false);
    }
  }

  async function confirmarEliminacion(): Promise<void> {
    if (!categoriaAEliminar || eliminando) return;

    setEliminando(true);
    try {
      const respuesta = await fetch(`/api/categorias/${categoriaAEliminar.id}`, {
        method: 'DELETE',
      });
      const cuerpo = (await respuesta.json()) as RespuestaApi<{ mensaje: string }>;

      if (!respuesta.ok || !cuerpo.exito) {
        setNotificacion({
          tipo: 'error',
          mensaje: !cuerpo.exito ? cuerpo.error.mensaje : 'No se pudo eliminar la categoría.',
        });
        setCategoriaAEliminar(null);
        return;
      }

      const nombreEliminado = categoriaAEliminar.nombre;
      setCategoriaAEliminar(null);
      setNotificacion({
        tipo: 'exito',
        mensaje: `Categoría «${nombreEliminado}» eliminada del catálogo.`,
      });
      router.refresh();
    } catch {
      setNotificacion({
        tipo: 'error',
        mensaje: 'Error de conexión al eliminar la categoría.',
      });
    } finally {
      setEliminando(false);
    }
  }

  return (
    <div className="transicion-entrada space-y-6">
      <div>
        <p className="text-xs font-semibold tracking-wider text-[#9a4a1c] uppercase">
          Administración del catálogo
        </p>
        <h1 className="mt-1 font-serif text-3xl font-semibold text-[#1c1917]">
          Categorías inmobiliarias
        </h1>
        <p className="mt-1 text-sm text-[#57534e]">
          Administra los tipos de propiedad disponibles para los agentes y para los filtros del
          portal público.
        </p>
      </div>

      {notificacion ? (
        <NotificacionEstado
          tipo={notificacion.tipo}
          mensaje={notificacion.mensaje}
          onCerrar={() => setNotificacion(null)}
        />
      ) : null}

      {/* Formulario de nueva categoría */}
      <section className="rounded-2xl border border-[#d6d3cd] bg-white p-5 shadow-xs sm:p-6">
        <h2 className="font-serif text-lg font-semibold text-[#1c1917]">Nueva categoría</h2>
        <form
          onSubmit={(e) => void manejarCrear(e)}
          noValidate
          className="mt-4 grid grid-cols-1 gap-3.5 md:grid-cols-12 md:items-end"
        >
          <div className="md:col-span-4">
            <label
              htmlFor="categoria-nombre-nuevo"
              className="mb-1.5 block text-xs font-semibold tracking-wide text-[#44403c] uppercase"
            >
              Nombre *
            </label>
            <input
              id="categoria-nombre-nuevo"
              type="text"
              required
              maxLength={80}
              value={nombreNuevo}
              onChange={(e) => setNombreNuevo(e.target.value)}
              placeholder="Ej. Galpón industrial, Dúplex..."
              className="block min-h-[2.75rem] w-full rounded-xl border border-[#78716c] bg-white px-3.5 py-2 text-sm text-[#1c1917] placeholder:text-[#78716c] hover:border-[#163832]"
            />
          </div>

          <div className="md:col-span-6">
            <label
              htmlFor="categoria-descripcion-nueva"
              className="mb-1.5 block text-xs font-semibold tracking-wide text-[#44403c] uppercase"
            >
              Descripción (opcional)
            </label>
            <input
              id="categoria-descripcion-nueva"
              type="text"
              maxLength={255}
              value={descripcionNueva}
              onChange={(e) => setDescripcionNueva(e.target.value)}
              placeholder="Breve referencia sobre los inmuebles incluidos en esta categoría."
              className="block min-h-[2.75rem] w-full rounded-xl border border-[#78716c] bg-white px-3.5 py-2 text-sm text-[#1c1917] placeholder:text-[#78716c] hover:border-[#163832]"
            />
          </div>

          <div className="md:col-span-2">
            <button
              type="submit"
              disabled={creando}
              className="inline-flex min-h-[2.75rem] w-full items-center justify-center gap-1.5 rounded-xl bg-[#163832] px-4 py-2 text-sm font-semibold text-white transition hover:bg-[#0f2924] disabled:opacity-65"
            >
              {creando ? (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              ) : (
                <Plus className="h-4 w-4" aria-hidden="true" />
              )}
              <span>Agregar</span>
            </button>
          </div>
        </form>

        {errorCrear ? (
          <p role="alert" className="mt-3 text-sm font-medium text-[#b91c1c]">
            {errorCrear}
          </p>
        ) : null}
      </section>

      {/* Listado de categorías existentes */}
      <section className="overflow-hidden rounded-2xl border border-[#d6d3cd] bg-white shadow-xs">
        <div className="flex items-center justify-between border-b border-[#ece7de] px-5 py-4 sm:px-6">
          <h2 className="font-serif text-lg font-semibold text-[#1c1917]">
            Categorías registradas ({categoriasIniciales.length})
          </h2>
        </div>

        <ul className="divide-y divide-[#ece7de]">
          {categoriasIniciales.map((cat) => {
            const enEdicion = editandoId === cat.id;
            const tienePropiedades = cat.totalPropiedades > 0;

            return (
              <li
                key={cat.id}
                className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6"
              >
                {enEdicion ? (
                  <div className="grid flex-1 grid-cols-1 gap-2.5 sm:grid-cols-12">
                    <input
                      type="text"
                      aria-label={`Editar nombre de ${cat.nombre}`}
                      value={nombreEditado}
                      onChange={(e) => setNombreEditado(e.target.value)}
                      maxLength={80}
                      className="min-h-[2.5rem] rounded-xl border border-[#163832] bg-white px-3 py-1.5 text-sm text-[#1c1917] sm:col-span-4"
                    />
                    <input
                      type="text"
                      aria-label={`Editar descripción de ${cat.nombre}`}
                      value={descripcionEditada}
                      onChange={(e) => setDescripcionEditada(e.target.value)}
                      maxLength={255}
                      placeholder="Descripción opcional"
                      className="min-h-[2.5rem] rounded-xl border border-[#78716c] bg-white px-3 py-1.5 text-sm text-[#1c1917] sm:col-span-5"
                    />
                    <div className="flex items-center gap-2 sm:col-span-3 sm:justify-end">
                      <button
                        type="button"
                        disabled={guardandoEdicion}
                        onClick={() => void guardarEdicion(cat.id)}
                        className="inline-flex min-h-[2.375rem] items-center gap-1 rounded-xl bg-[#163832] px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-[#0f2924] disabled:opacity-65"
                      >
                        {guardandoEdicion ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                        ) : (
                          <Check className="h-3.5 w-3.5" aria-hidden="true" />
                        )}
                        <span>Guardar</span>
                      </button>
                      <button
                        type="button"
                        disabled={guardandoEdicion}
                        onClick={() => setEditandoId(null)}
                        className="inline-flex min-h-[2.375rem] items-center gap-1 rounded-xl border border-[#78716c] bg-white px-3 py-1.5 text-xs font-semibold text-[#1c1917] hover:bg-[#f1ede4]"
                      >
                        <X className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Cancelar</span>
                      </button>
                    </div>
                  </div>
                ) : (
                  <>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2.5">
                        <span className="inline-flex items-center gap-1.5 font-serif text-base font-semibold text-[#1c1917]">
                          <Tag className="h-4 w-4 text-[#9a4a1c]" aria-hidden="true" />
                          <span>{cat.nombre}</span>
                        </span>
                        <span className="rounded-full bg-[#f1ede4] px-2.5 py-0.5 text-xs font-semibold text-[#44403c] tabular-nums">
                          {cat.totalPropiedades} propiedad(es)
                        </span>
                      </div>
                      {cat.descripcion ? (
                        <p className="mt-1 text-sm text-[#57534e]">{cat.descripcion}</p>
                      ) : (
                        <p className="mt-1 text-xs text-[#78716c] italic">Sin descripción.</p>
                      )}
                    </div>

                    <div className="flex shrink-0 items-center gap-2">
                      <button
                        type="button"
                        onClick={() => iniciarEdicion(cat)}
                        aria-label={`Editar categoría: ${cat.nombre}`}
                        className="inline-flex min-h-[2.375rem] items-center gap-1.5 rounded-xl border border-[#78716c] bg-white px-3.5 py-1.5 text-xs font-semibold text-[#1c1917] transition hover:border-[#163832] hover:bg-[#f1ede4]"
                      >
                        <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Editar</span>
                      </button>
                      <button
                        type="button"
                        disabled={tienePropiedades}
                        onClick={() => setCategoriaAEliminar(cat)}
                        aria-label={`Eliminar categoría: ${cat.nombre}`}
                        title={
                          tienePropiedades
                            ? 'No se puede eliminar mientras tenga propiedades asociadas'
                            : 'Eliminar categoría'
                        }
                        className="inline-flex min-h-[2.375rem] items-center gap-1.5 rounded-xl border border-[#b91c1c]/40 bg-white px-3 py-1.5 text-xs font-semibold text-[#b91c1c] transition hover:bg-[#fef2f2] disabled:cursor-not-allowed disabled:border-[#d6d3cd] disabled:text-[#a8a29e] disabled:hover:bg-white"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Eliminar</span>
                      </button>
                    </div>
                  </>
                )}
              </li>
            );
          })}
        </ul>
      </section>

      <DialogoConfirmacion
        abierto={categoriaAEliminar !== null}
        titulo="¿Eliminar esta categoría?"
        descripcion={
          categoriaAEliminar
            ? `Se eliminará permanentemente la categoría «${categoriaAEliminar.nombre}» del catálogo.`
            : ''
        }
        etiquetaConfirmar="Sí, eliminar categoría"
        etiquetaCancelar="Cancelar"
        procesando={eliminando}
        onCancelar={() => setCategoriaAEliminar(null)}
        onConfirmar={() => void confirmarEliminacion()}
      />
    </div>
  );
}
